import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

/**
 * Flat config (ESLint 9+/10). Replaces the deprecated `.eslintrc.cjs`.
 *
 * The rules intentionally mirror the previous `.eslintrc.cjs` so the migration
 * does not churn the codebase: everything that used to be a warning stays a
 * warning, and the UI-layer import restriction stays an error.
 */
export default [
    {
        ignores: [
            'vendor/**',
            'node_modules/**',
            'public/build/**',
            'storage/**',
            'bootstrap/cache/**',
            'public/js/**',
        ],
    },
    js.configs.recommended,
    {
        files: ['resources/js/**/*.{js,jsx}', 'public/sw.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            parserOptions: {
                ecmaFeatures: { jsx: true },
            },
            globals: {
                ...globals.browser,
                route: 'readonly',
            },
        },
        settings: {
            react: { version: '19.0' },
        },
        plugins: {
            react,
            'react-hooks': reactHooks,
        },
        rules: {
            ...react.configs.recommended.rules,
            ...reactHooks.configs.recommended.rules,
            'react/prop-types': 'off',
            'react/react-in-jsx-scope': 'off',
            'react/jsx-uses-react': 'off',
            'react/no-unescaped-entities': 'off',
            'react/no-children-prop': 'off',
            'react/no-unknown-property': 'warn',
            'react-hooks/exhaustive-deps': 'warn',
            'react-hooks/rules-of-hooks': 'warn',
            'no-prototype-builtins': 'warn',
            'no-empty': 'warn',
            'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],

            // --- React Compiler rules (plugin v7) ---
            // These are advisory and flag ~50 pre-existing patterns across the
            // codebase (mostly "hydrate state from props in an effect", which is
            // a deliberate pattern here because page props are the source of
            // truth). Turning them on wholesale would require a component-by-
            // component rewrite, so they stay off until the codebase is
            // migrated to the React Compiler. Re-enable one at a time and fix
            // the offenders before flipping it back on.
            'react-hooks/set-state-in-effect': 'off',
            'react-hooks/static-components': 'off',
            'react-hooks/immutability': 'off',
            'react-hooks/refs': 'off',
            'react-hooks/preserve-manual-memoization': 'off',
        },
    },
    {
        // UI primitives must stay presentational: no routing, no data access.
        files: ['resources/js/Components/UI/**/*.{js,jsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: [
                                '@inertiajs/react',
                                'axios',
                                '../../Services/*',
                                '../../Utils/*',
                                '../../Pages/*',
                            ],
                            message: 'UI components must remain presentational.',
                        },
                    ],
                },
            ],
        },
    },
    {
        // Inertia's <Head> uses `head-key` to dedupe tags; it is not a DOM
        // attribute, so the JSX prop whitelist cannot know about it.
        files: ['resources/js/Components/Public/PublicSeo.jsx'],
        rules: {
            'react/no-unknown-property': 'off',
        },
    },
    {
        // Tests and node-side scripts run outside the browser.
        files: ['resources/js/**/*.test.{js,jsx}', 'resources/js/test/**/*.js'],
        languageOptions: {
            globals: {
                ...globals.node,
            },
        },
    },
];
