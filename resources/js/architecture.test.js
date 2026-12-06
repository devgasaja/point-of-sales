import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import process from 'node:process';
import { parse } from '@babel/parser';
import { describe, expect, it } from 'vitest';

const sourceRoot = join(process.cwd(), 'resources/js');

/**
 * Counts JSX elements whose name matches, stopping at the first match.
 *
 * The depth limit matters: `<Field label="Cari"><SearchInput/></Field>` is one
 * grid cell, not two. Once a wrapper is counted its children are not scanned.
 *
 * Uses the real JSX parser instead of regexes: filter bars nest wrappers,
 * conditional guards and render props, and counting `<Field` with a regex
 * silently miscounts the ones split across lines.
 */
function countTopLevel(nodes, matcher) {
    let total = 0;
    const visit = (node) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) return node.forEach(visit);
        if (node.type === 'JSXElement') {
            if (matcher.test(node.openingElement.name?.name ?? '')) {
                total += 1;
                return;
            }
        }
        for (const value of Object.values(node)) visit(value);
    };
    visit(nodes);

    return total;
}

function walk(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = join(directory, entry.name);

        return entry.isDirectory() ? walk(path) : [path];
    });
}

const sourceFiles = walk(sourceRoot).filter(
    (file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file),
);

/**
 * Path relative to `resources/js`, always with forward slashes.
 *
 * `path.relative()` returns backslashes on Windows, which silently broke the
 * allowlists below (`Components/UI/...` never matched `Components\UI\...`).
 * Normalising here keeps the rules portable across OSes.
 */
function rel(file) {
    return relative(sourceRoot, file).split(sep).join('/');
}

/** True when the file lives in the UI primitive layer, which owns raw elements. */
function isUiPrimitive(file) {
    return rel(file).startsWith('Components/UI/');
}

function importsOf(file) {
    return [...readFileSync(file, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)].map(
        (match) => match[1],
    );
}

describe('frontend architecture', () => {
    it('keeps UI primitives free of framework and domain imports', () => {
        const uiRoot = join(sourceRoot, 'Components/UI');
        const allowed =
            /^(react$|react\/|@headlessui\/react$|@tabler\/icons-react$|tailwind-merge$|\.\/)/;
        const violations = walk(uiRoot)
            .filter((file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file))
            .flatMap((file) =>
                importsOf(file)
                    .filter((specifier) => !allowed.test(specifier))
                    .map((specifier) => `${rel(file)} -> ${specifier}`),
            );

        expect(violations).toEqual([]);
    });

    it('uses the App folder for dashboard chrome', () => {
        const legacy =
            /@\/Components\/Dashboard\/(AuthDropdown|LanguageSwitcher|LinkItem|LinkItemDropdown|Navbar|Notification|OutletSwitcher|SetupChecklist|Sidebar)/;
        const violations = sourceFiles
            .filter((file) => legacy.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('keeps App components out of page modules', () => {
        const appRoot = join(sourceRoot, 'Components/App');
        const violations = walk(appRoot)
            .filter((file) => /\.(js|jsx)$/.test(file))
            .flatMap((file) =>
                importsOf(file)
                    .filter(
                        (specifier) =>
                            specifier.includes('@/Pages') || specifier.includes('/Pages/'),
                    )
                    .map((specifier) => `${rel(file)} -> ${specifier}`),
            );

        expect(violations).toEqual([]);
    });

    it('does not use raw native inputs outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !isUiPrimitive(file))
            .filter((file) => /<input\b/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not use native date inputs outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !isUiPrimitive(file))
            .filter((file) => /type=["'](date|datetime-local)["']/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not render icons inside page headings', () => {
        const violations = sourceFiles
            .filter((file) => /<h1[\s\S]*?<\/h1>/.test(readFileSync(file, 'utf8')))
            .filter((file) => {
                const headings = readFileSync(file, 'utf8').match(/<h1[\s\S]*?<\/h1>/g) ?? [];

                return headings.some((heading) => /<Icon|<svg/.test(heading));
            })
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('uses PageHeader or a documented heading exception', () => {
        const allowed = new Set([
            'Components/App/Navbar.jsx',
            'Components/UI/PageHeader.jsx',
            'Pages/Error.jsx',
            'Pages/Welcome.jsx',
            'Pages/Public/Contributing.jsx',
            'Pages/Public/Documentation.jsx',
            'Pages/Public/Features.jsx',
            'Pages/Public/Roadmap.jsx',
        ]);
        const violations = sourceFiles
            .filter((file) => /<h1\b/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file))
            .filter((file) => !allowed.has(file));

        expect(violations).toEqual([]);
    });

    it('does not define local formatters or status badges outside shared utilities', () => {
        const allowed = new Set(['Utils/format.js', 'Utils/status.js']);
        const pattern =
            /(?:function|const)\s+(formatCurrency|formatDate|formatDateTime|formatTime|formatNumber|formatPrice|formatPercentage|statusBadge)\b/;
        const violations = sourceFiles
            .filter((file) => !allowed.has(rel(file)))
            .filter((file) => pattern.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not use raw textarea elements outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !isUiPrimitive(file))
            .filter((file) => /<textarea\b/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('keeps translation locales key-for-key aligned', () => {
        const flatten = (value, prefix = '') =>
            Object.entries(value).flatMap(([key, child]) => {
                const path = prefix ? `${prefix}.${key}` : key;
                return child && typeof child === 'object' && !Array.isArray(child)
                    ? flatten(child, path)
                    : [path];
            });
        const id = JSON.parse(readFileSync(join(sourceRoot, 'i18n/locales/id.json'), 'utf8'));
        const en = JSON.parse(readFileSync(join(sourceRoot, 'i18n/locales/en.json'), 'utf8'));

        expect(flatten(id).sort()).toEqual(flatten(en).sort());
    });

    it('does not use raw tables outside the UI layer and documented exceptions', () => {
        const allowed = new Set([
            'Components/UI/Table.jsx',
            'Components/Receipt/PrintInvoiceView.jsx',
            'Pages/Public/Contributing.jsx',
        ]);
        const violations = sourceFiles
            .filter((file) => /<table\b/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file))
            .filter((file) => !allowed.has(file));

        expect(violations).toEqual([]);
    });

    it('does not use raw select elements in route pages', () => {
        const violations = walk(join(sourceRoot, 'Pages'))
            .filter((file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file))
            .filter((file) => /<select\b/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not import legacy primitives or Breeze components', () => {
        const legacy =
            /Components\/(Dashboard\/(Button|Checkbox|Input|InputSelect|ListBox|Modal|Search|Table|TextArea)|ApplicationLogo|DangerButton|Dropdown|InputError|InputLabel|Modal|NavLink|PrimaryButton|ResponsiveNavLink|SecondaryButton|TextInput)/;
        const violations = sourceFiles
            .filter((file) => legacy.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not use raw buttons outside the UI layer', () => {
        const violations = sourceFiles
            .filter((file) => !isUiPrimitive(file))
            .filter((file) => /<button\b/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not use native blocking dialogs in UI code', () => {
        const violations = sourceFiles
            .filter((file) =>
                /window\.confirm|[^.\w]confirm\(|window\.prompt|[^.\w]prompt\(|window\.alert|[^.\w]alert\(/.test(
                    readFileSync(file, 'utf8'),
                ),
            )
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not use raw modal shells outside UI and layouts', () => {
        const allowed = /^(Components\/UI\/|Layouts\/)/;
        const violations = sourceFiles
            .filter((file) => !allowed.test(rel(file)))
            .filter((file) => /fixed inset-0/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not format dates or amounts with ad-hoc Intl/toLocaleString in pages', () => {
        const violations = walk(join(sourceRoot, 'Pages'))
            .filter((file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file))
            .filter((file) =>
                /toLocaleString|toLocaleDateString|toLocaleTimeString/.test(
                    readFileSync(file, 'utf8'),
                ),
            )
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    it('does not hand-style card surfaces in pages', () => {
        // A card must be <Card>. The tell-tale is the full surface recipe typed
        // by hand: white surface, slate border in both themes, and one of the
        // card radii. Badges, side panels and full-bleed sections do not match.
        // Print views and the marketing page are exempt (paper/landing layout).
        const allowed = new Set(['Pages/Dashboard/Transactions/Print.jsx', 'Pages/Welcome.jsx']);
        const violations = [];

        for (const file of walk(join(sourceRoot, 'Pages'))) {
            if (!/\.jsx$/.test(file) || /\.test\.jsx$/.test(file)) continue;
            if (allowed.has(rel(file))) continue;

            const src = readFileSync(file, 'utf8');
            const classNames = src.match(/className=\{?[`"][^`"]*[`"]/g) ?? [];

            const isCard = (cls) => {
                // `bg-white/80` is a translucent overlay, not a card surface, so
                // an opacity suffix must not count as the card background.
                if (!/(?<![\w/-])bg-white(?![\w/-])/.test(cls)) return false;
                if (!/(?<![\w/-])dark:bg-slate-900(?![\w/-])/.test(cls)) return false;
                if (!/(?<![\w/-])border-slate-200(?![\w/-])/.test(cls)) return false;
                if (!/(?<![\w/-])dark:border-slate-800(?![\w/-])/.test(cls)) return false;
                return /(?<![\w-])rounded-(?:xl|lg|2xl)(?![\w-])/.test(cls);
            };

            if (classNames.some(isCard)) violations.push(rel(file));
        }

        expect(violations).toEqual([]);
    });

    it('uses the compact vertical rhythm instead of space-y-6 in pages', () => {
        const violations = walk(join(sourceRoot, 'Pages'))
            .filter((file) => /\.(js|jsx)$/.test(file) && !/\.test\.(js|jsx)$/.test(file))
            .filter((file) => /space-y-6/.test(readFileSync(file, 'utf8')))
            .map((file) => rel(file));

        expect(violations).toEqual([]);
    });

    // Filter bars must line up in a single row on desktop. Two failure modes we
    // keep hitting: a grid with fewer columns than controls (the extra control
    // drops to its own row), and a breakpoint so low that every field is
    // squeezed under ~140px and clips its own value.
    //
    // Only filter bars are checked: a filter bar is a labelled grid whose first
    // control is a search box or a labelled `Field`, and whose controls are all
    // single-line inputs. Create/Edit forms wrap whole sections and legitimately
    // need several rows.
    it('lays filter bars out in one row on desktop', () => {
        const CONTROL = /^(Field|SearchInput|DateInput|DateRangeInput|Combobox)$/;
        const SUBMIT = /^(Button|IconButton|PrimaryButton)$/;
        const MULTILINE = /^(Textarea|TextareaInput|RichText|Editor)$/;
        // A filter bar never fits one row below `md`, and 5+ fields need `lg`.
        const MIN_WIDEST = { 2: 'sm', 3: 'md', 4: 'lg', 5: 'lg' };

        const order = ['base', 'sm', 'md', 'lg', 'xl', '2xl'];
        const violations = [];

        for (const file of walk(join(sourceRoot, 'Pages'))) {
            if (!/\.jsx$/.test(file) || /\.test\.jsx$/.test(file)) continue;

            const source = readFileSync(file, 'utf8');
            const ast = parse(source, { sourceType: 'module', plugins: ['jsx'] });
            const where = (node) =>
                `${rel(file)}:${source.slice(0, node.start).split('\n').length}`;

            const visit = (node) => {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) return node.forEach(visit);

                if (node.type === 'JSXElement') {
                    const attr = (name) =>
                        node.openingElement.attributes.find(
                            (a) => a.name?.name === name && a.value?.type === 'StringLiteral',
                        )?.value.value ?? '';
                    const className = attr('className');
                    const bodyClassName = attr('bodyClassName');
                    const tag = node.openingElement.name?.name ?? '';
                    const hasGrid = (value) => /(?<![\w:-])(?:[\w]+:)?grid-cols-\d+/.test(value);

                    // `Card` renders `className` on the outer shell and wraps the
                    // children in its own body `<div>`. A grid handed to
                    // `className` therefore has exactly one child (that body div),
                    // so `grid-cols-*`/`items-end` never reach the fields. Grid
                    // classes belong in `bodyClassName`.
                    if (tag === 'Card' && hasGrid(className)) {
                        violations.push(
                            `${where(node)} Card grid belongs in bodyClassName, not className`,
                        );
                    }

                    const count = (matcher) => countTopLevel(node.children, matcher);
                    const fields = count(
                        /^(Field|SearchInput|DateInput|DateRangeInput|Combobox|div)$/,
                    );
                    const inputs = count(/^(Field|SearchInput|DateInput|DateRangeInput|Combobox)$/);
                    // Card filter bars live on the body wrapper; other wrappers
                    // (form, div) use className directly.
                    const gridSource = `${className} ${bodyClassName}`;
                    const grid = gridSource.match(/(?<![\w:-])(?:\w+:)?grid-cols-\d+/g) ?? [];

                    const isFilterBar =
                        count(/^(Field|SearchInput)$/) > 0 &&
                        count(MULTILINE) === 0 &&
                        gridSource.includes('items-end');

                    // A submit button is a grid cell too: it must share the row.
                    const cells = fields + (count(SUBMIT) > 0 ? 1 : 0);

                    if (isFilterBar && inputs >= 2 && grid.length) {
                        const columns = grid.map((token) => ({
                            prefix: token.match(/^(\w+):/)?.[1] ?? 'base',
                            count: Number(token.split('-').pop()),
                        }));
                        const widest = columns.reduce((a, b) => (b.count >= a.count ? b : a));
                        const required = MIN_WIDEST[cells] ?? 'lg';

                        if (cells > widest.count) {
                            violations.push(
                                `${where(node)} ${cells} controls, only ${widest.count} columns`,
                            );
                        } else if (order.indexOf(widest.prefix) < order.indexOf(required)) {
                            violations.push(
                                `${where(node)} one row only from "${widest.prefix}" (needs "${required}")`,
                            );
                        }
                    }
                }

                for (const value of Object.values(node)) visit(value);
            };

            visit(ast);
        }

        expect(violations).toEqual([]);
    });

    // A filter bar is a row of controls that must look like one row: same
    // height, one label each. Regressions this catches:
    //   - a control sizing itself differently (SearchInput hard-coded `h-11`
    //     while Input/Select/DateInput were `px-3 py-2`, roughly 38px);
    //   - `className="h-11"` restated on controls that already carry it, which
    //     silently did nothing once the default moved into the primitive;
    //   - `Field` + `SearchInput` both given a label, printing it twice.
    it('gives every filter-bar control the same height and one label', () => {
        const CONTROL = /^(Field|SearchInput|Input|Select|DateInput|DateTimeInput|Combobox)$/;
        const MULTILINE = /^(Textarea|TextareaInput|RichText|Editor)$/;

        // Each primitive owns its height, so callers never need to restate it.
        const selfSized = {
            'Components/UI/Input.jsx': /\bh-11\b/,
            'Components/UI/Select.jsx': /md:\s*'h-11/,
            'Components/UI/DateInput.jsx': /\bh-11\b/,
            'Components/UI/Combobox.jsx': /\bh-11\b/,
            'Components/UI/SearchInput.jsx': /'h-11 pl-9'/,
        };

        const violations = [];

        for (const [file, pattern] of Object.entries(selfSized)) {
            const source = readFileSync(join(sourceRoot, file), 'utf8');
            if (!pattern.test(source)) violations.push(`${file} no longer sizes itself to h-11`);
        }

        for (const file of walk(join(sourceRoot, 'Pages'))) {
            if (!/\.jsx$/.test(file) || /\.test\.jsx$/.test(file)) continue;

            const source = readFileSync(file, 'utf8');
            if (!source.includes('items-end')) continue;

            const ast = parse(source, { sourceType: 'module', plugins: ['jsx'] });
            const where = (node) =>
                `${rel(file)}:${source.slice(0, node.start).split('\n').length}`;
            const attrOf = (node, name) =>
                node.openingElement.attributes.find(
                    (a) => a.name?.name === name && a.value?.type === 'StringLiteral',
                )?.value.value ?? '';

            const visit = (node) => {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) return node.forEach(visit);

                if (node.type === 'JSXElement') {
                    const combined = `${attrOf(node, 'className')} ${attrOf(node, 'bodyClassName')}`;
                    const isFilterBar =
                        combined.includes('items-end') &&
                        countTopLevel(node.children, CONTROL) >= 2 &&
                        countTopLevel(node.children, MULTILINE) === 0;

                    if (isFilterBar) {
                        // Walk each cell; remember whether we are inside a Field.
                        const scan = (child, insideField = false) => {
                            if (!child || typeof child !== 'object') return;
                            if (Array.isArray(child)) return child.forEach((c) => scan(c, insideField));
                            if (child.type === 'JSXElement') {
                                const tag = child.openingElement.name?.name ?? '';
                                const nextInside = insideField || tag === 'Field';

                                if (/^(Input|Select|DateInput|DateTimeInput|Combobox)$/.test(tag)) {
                                    if (attrOf(child, 'className').split(/\s+/).includes('h-11')) {
                                        violations.push(
                                            `${where(child)} ${tag} restates h-11; the primitive owns it`,
                                        );
                                    }
                                }
                                if (tag === 'SearchInput' && insideField && attrOf(child, 'label')) {
                                    violations.push(
                                        `${where(child)} SearchInput inside Field prints two labels`,
                                    );
                                }

                                for (const value of Object.values(child)) scan(value, nextInside);
                                return;
                            }
                            for (const value of Object.values(child)) scan(value, insideField);
                        };
                        scan(node.children);
                    }
                }

                for (const value of Object.values(node)) visit(value);
            };

            visit(ast);
        }

        expect(violations).toEqual([]);
    });

    it('keeps the removed dead files deleted', () => {
        const removed = [
            'Pages/Dashboard.jsx',
            'Components/POS/index.jsx',
            'Components/POS/PaymentPanel.jsx',
            'Components/POS/SearchBar.jsx',
            'Components/POS/BarcodeScanner.jsx',
            'Components/POS/CartPanel.jsx',
            'Components/Checkbox.jsx',
            'Components/ApplicationLogo.jsx',
            'Components/DangerButton.jsx',
            'Components/Dropdown.jsx',
            'Components/InputError.jsx',
            'Components/InputLabel.jsx',
            'Components/Modal.jsx',
            'Components/NavLink.jsx',
            'Components/PrimaryButton.jsx',
            'Components/ResponsiveNavLink.jsx',
            'Components/SecondaryButton.jsx',
            'Components/TextInput.jsx',
            'Components/Dashboard/Button.jsx',
            'Components/Dashboard/Checkbox.jsx',
            'Components/Dashboard/Input.jsx',
            'Components/Dashboard/InputSelect.jsx',
            'Components/Dashboard/ListBox.jsx',
            'Components/Dashboard/Modal.jsx',
            'Components/Dashboard/Search.jsx',
            'Components/Dashboard/Table.jsx',
            'Components/Dashboard/TextArea.jsx',
            'Layouts/AuthenticatedLayout.jsx',
            'Layouts/GuestLayout.jsx',
        ];

        expect(removed.filter((file) => existsSync(join(sourceRoot, file)))).toEqual([]);
    });
});
