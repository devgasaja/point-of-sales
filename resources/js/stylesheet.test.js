// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Guards the Tailwind v4 migration against the failure mode that cost the most
 * time during it: the theme compiling fine but brand colours silently
 * resolving to the fallback palette.
 *
 * jsdom cannot evaluate CSS custom properties, so the checks are source-level:
 * the built stylesheet must reference the runtime brand variables, and the
 * `@theme` blocks must be `inline` so they do not shadow them.
 *
 * Run `npm run build` first. The suite is skipped when no build exists (CI runs
 * tests before the build).
 */
const buildDir = 'public/build/assets';
const built = existsSync(buildDir)
    ? readdirSync(buildDir).find((n) => n.startsWith('app-') && n.endsWith('.css'))
    : undefined;

describe.skipIf(!built)('built stylesheet', () => {
    const css = readFileSync(`${buildDir}/${built}`, 'utf8');

    it('resolves brand utilities through the runtime CSS variables', () => {
        // v4 emits the utility as `rgb(var(--color-primary-600))` when the
        // theme block is `inline`; a plain `@theme` would bake in a literal.
        expect(css).toContain('.bg-primary-600{background-color:rgb(var(--color-primary-600))}');
        expect(css).toContain('.text-primary-500{color:rgb(var(--color-primary-500))}');
    });

    it('leaves the runtime brand variables unshadowed', () => {
        // The build always contains `--color-primary-600: rgb(var(--color-primary-600))`
        // inside `@layer theme` (Tailwind inlines the token). That is harmless
        // *only* because design-tokens.css re-declares the name as a raw triplet
        // in an unlayered `:root`, which wins over any @layer. If that
        // declaration ever disappears, brand colours break silently.
        expect(css).toMatch(
            /--color-primary-600:\s*185\s+28\s+28|--color-primary-600:\s*\d+\s+\d+\s+\d+;/,
        );
        expect(css).not.toMatch(/--color-primary-600:\s*#/);
    });

    it('emits each custom animation utility exactly once', () => {
        // design-tokens.css hand-writes these; declaring them in `@theme` too
        // produced two competing rules whose winner depended on order.
        for (const name of ['animate-pulse-subtle', 'animate-slide-in', 'animate-slide-up']) {
            const hits = css.match(new RegExp(`\\.${name}\\{`, 'g')) ?? [];
            expect(hits, `${name} emitted ${hits.length}x`).toHaveLength(1);
        }
    });

    it('keeps custom spacing, touch-target and duration utilities', () => {
        expect(css).toContain('.min-h-touch{min-height:2.75rem}');
        expect(css).toContain('.duration-250{');
        expect(css).toContain('transition-duration:.25s');
    });

    /*
     * Regression: the neutral palette must keep Tailwind's own values.
     *
     * design-tokens.css used to declare `--color-slate-*` as raw channel
     * triplets. v4 emits a plain `:root` from that file into
     * `@layer utilities`, which beats `@layer theme`, so the triplet replaced
     * Tailwind's `oklch(...)` value. In the browser this made `bg-slate-*`
     * backgrounds invalid (transparent) and `border-slate-*` fall through to
     * slate-900, so every surface looked like a hard dark outline. Verified in
     * headless Chromium before and after the fix.
     */
    const tailwindPalettes = [
        'slate',
        'gray',
        'zinc',
        'neutral',
        'stone',
        'red',
        'orange',
        'amber',
        'yellow',
        'lime',
        'green',
        'emerald',
        'teal',
        'cyan',
        'sky',
        'blue',
        'indigo',
        'violet',
        'purple',
        'fuchsia',
        'pink',
        'rose',
    ];

    it('never overrides a built-in Tailwind palette with raw triplets', () => {
        for (const name of tailwindPalettes) {
            const re = new RegExp(`--color-${name}-\\d+:\\s*\\d{1,3} \\d{1,3} \\d{1,3}`, 'g');
            const hits = css.match(re) ?? [];
            expect(hits, `${name} overridden: ${hits.join(', ')}`).toHaveLength(0);
        }
    });

    it('keeps neutral utilities resolving to real colours', () => {
        // `.bg-slate-200` must point at a theme variable, not a bare triplet.
        expect(css).toMatch(/\.bg-slate-200\{background-color:var\(--color-slate-200\)\}/);
        expect(css).toMatch(/--color-slate-200:\s*oklch\(/);
        expect(css).not.toMatch(/--color-slate-200:\s*\d{1,3} \d{1,3} \d{1,3}/);
    });

    it('keeps derived neutral tokens pointing at the palette', () => {
        // design-tokens.css still derives --border-default/--text-primary from
        // `var(--color-slate-*)`; removing the palette would leave them empty.
        expect(css).toContain('--border-default:var(--color-slate-200)');
    });
});

/*
 * Regression: `border` without a colour class paints a black outline.
 *
 * v4's `border` utility only sets `border-width`; it does not default the
 * colour the way v3's preflight did. An uncoloured `border` therefore resolves
 * to `currentColor`, so any surface whose text inherits the document default
 * (e.g. the navbar dropdowns) rendered a hard black ring — the exact symptom
 * that showed up on the account and notification menus.
 *
 * This scans the source rather than the build, because the offending class can
 * sit on either side of a template literal.
 */
describe('border utilities', () => {
    const walk = (dir) =>
        readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
            const path = `${dir}/${entry.name}`;
            if (entry.isDirectory()) return walk(path);
            return entry.name.endsWith('.jsx') ? [path] : [];
        });

    const colourClass =
        /(?<!dark:)\bborder-(x|y|t|r|b|l|s|e)?-?(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black|transparent|current|primary|accent|danger|warning|success|info)\b|\$\{|tones\[/;

    it('always pairs a border width with a colour', () => {
        const offenders = [];

        for (const file of walk('resources/js')) {
            readFileSync(file, 'utf8')
                .split('\n')
                .forEach((line, index) => {
                    if (!/className=/.test(line)) return;
                    // `dark:`-only colours do not help the light theme, which is
                    // where the black ring showed up, so they are stripped first.
                    const light = line.replace(/dark:[\w:./[\]-]+/g, '');
                    // A width utility on its own: `border`, `border-b`, `border-t`…
                    if (!/(?<![\w-])border(-[trblxyse])?(?![\w-])/.test(light)) return;
                    if (colourClass.test(light)) return;
                    // `border-0` / `border-2` carry their own width, no colour needed.
                    if (/(?<![\w-])border-\d/.test(light)) return;
                    offenders.push(`${file}:${index + 1} ${line.trim()}`);
                });
        }

        expect(offenders, offenders.join('\n')).toEqual([]);
    });
});
