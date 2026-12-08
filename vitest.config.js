import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    test: {
        // Default to `node` (pure logic tests stay fast) and opt into `jsdom`
        // per file with a `// @vitest-environment jsdom` docblock.
        //
        // Vitest 4 removed `environmentMatchGlobs`, which used to select the
        // environment by path; the docblock is the supported replacement.
        environment: 'node',
        include: ['resources/js/**/*.test.{js,jsx}'],
        setupFiles: ['resources/js/test/setup.js'],
    },
});