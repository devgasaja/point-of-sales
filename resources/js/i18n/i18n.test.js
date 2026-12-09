import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

const sourceRoot = join(process.cwd(), 'resources/js');
const localeRoot = join(sourceRoot, 'i18n/locales');

function walk(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = join(directory, entry.name);

        return entry.isDirectory() ? walk(path) : [path];
    });
}

function rel(file) {
    return relative(sourceRoot, file).split(sep).join('/');
}

const sourceFiles = walk(sourceRoot).filter(
    (file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file),
);

function read(file) {
    return readFileSync(file, 'utf8');
}

/** Flattens a locale bundle into dotted key paths so sets can be compared. */
function flatten(value, prefix = '') {
    return Object.entries(value).flatMap(([key, child]) => {
        const path = prefix ? `${prefix}.${key}` : key;

        // Container paths are valid translation targets too: `returnObjects`
        // resolves an array or object (e.g. landing page card lists).
        return child !== null && typeof child === 'object'
            ? [path, ...flatten(child, path)]
            : [path];
    });
}

describe('i18n', () => {
    /**
     * The app ships a single language. If a second locale is ever reintroduced,
     * do it deliberately: this test exists so it cannot slip back in by accident
     * and leave panels half translated.
     */
    it('pins the runtime locale to Indonesian', () => {
        const config = read(join(sourceRoot, 'i18n/index.js'));

        expect(config).toMatch(/supportedLngs:\s*\['id'\]/);
        expect(config).toMatch(/fallbackLng:\s*'id'/);
        expect(config).toMatch(/lng:\s*'id'/);
        expect(config).toMatch(/detection:\s*false/);
        expect(config).not.toMatch(/i18next-browser-languagedetector/);
    });

    it('does not ship a language switcher', () => {
        // Anything that changes the language at runtime would put us straight
        // back into mixed-language screens.
        const switcher =
            /changeLanguage\s*\(|i18n\.languages|LanguageSwitcher|LanguageMenu|localStorage\.setItem\(\s*['"]i18nextLng/;
        const violations = sourceFiles
            .filter((file) => switcher.test(read(file)))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('keeps the Indonesian bundle free of untranslated English placeholders', () => {
        const id = JSON.parse(read(join(localeRoot, 'id.json')));

        // A key whose Indonesian value is byte-identical to an English-only UI
        // word means the copy was never translated. Loanwords that Indonesian
        // actually uses (Total, Status, Filter, Export, Upload, ...) are
        // deliberately absent here.
        const suspicious = [
            'Save',
            'Cancel',
            'Delete',
            'Search',
            'Loading',
            'Submit',
            'Next',
            'Previous',
            'Close',
            'Back',
            'Sign in',
            'Sign out',
        ];
        const offenders = flatten(id).filter((key) => {
            const value = key
                .split('.')
                .reduce((node, part) => (node == null ? node : node[part]), id);

            return suspicious.includes(value);
        });

        expect(offenders).toEqual([]);
    });

    /**
     * A `t('foo.bar')` with no matching key renders the raw key on screen, which
     * is worse than the hardcoded Indonesian it replaced. Catch that at build
     * time rather than in a screenshot.
     */
    it('resolves every static t() key used in the source', () => {
        // The landing pages load a separate lazy namespace (`landing`), so the
        // lookup set depends on which namespace a file binds via useTranslation.
        const namespaces = {
            translation: new Set(flatten(JSON.parse(read(join(localeRoot, 'id.json'))))),
            landing: new Set(flatten(JSON.parse(read(join(localeRoot, 'landing-id.json'))))),
        };

        // Only literal string keys are checked; template literals and dynamic
        // names (e.g. `status.${ns}.${value}`) cannot be verified statically.
        const call = /(?:^|[^\w.])t\(\s*'([\w.]+)'/g;
        const binding = /useTranslation\(\s*'(\w+)'/;
        const missing = [];

        for (const file of sourceFiles) {
            const source = read(file);
            const bound = binding.exec(source);
            const known = namespaces[bound ? bound[1] : 'translation'];

            if (!known) {
                missing.push(`${rel(file)}: unknown namespace '${bound[1]}'`);
                continue;
            }

            let match;

            call.lastIndex = 0;

            while ((match = call.exec(source))) {
                const key = match[1];

                if (!known.has(key)) missing.push(`${rel(file)}: ${key}`);
            }
        }

        expect(missing).toEqual([]);
    });
});
