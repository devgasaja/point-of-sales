import './bootstrap';
import '../css/app.css';
import './i18n';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { ThemeSwitcherProvider } from './Context/ThemeSwitcherContext';
import { OnlineStatusProvider } from './Context/OnlineStatusContext';
import { BrandProvider } from './Context/BrandContext';

// The document title suffix comes from the shared brand props rather than a
// hardcoded constant, so renaming the app in Settings renames the tab too.
const initialBrand = window.__INERTIA_SHARED__?.brand ?? null;
const appName = initialBrand?.name ?? document.title ?? '';

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js');
    });
}

createInertiaApp({
    title: (title) => (appName ? `${title} - ${appName}` : title),
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <BrandProvider brand={props.initialPage.props.brand}>
                <ThemeSwitcherProvider>
                    <OnlineStatusProvider>
                        <App {...props} />
                    </OnlineStatusProvider>
                </ThemeSwitcherProvider>
            </BrandProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

