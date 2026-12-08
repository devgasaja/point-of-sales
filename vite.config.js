import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
        laravel({
            input: 'resources/js/app.jsx',
            refresh: true,
        }),
        react(),
    ],
    build: {
        // Vite's default chunking already splits per page (Inertia lazy
        // imports). An explicit `manualChunks` was measured to be *worse*
        // here: it merged page-only code into a shared vendor chunk that every
        // page had to download. Keep the default and only track the budget.
        //
        // Entry budget: ~565 KB raw / ~175 KB gzip. Everything else is
        // per-page. If this trips, find the heavy import first
        // (`npx vite-bundle-visualizer`) instead of raising the limit.
        chunkSizeWarningLimit: 600,
    },
});

