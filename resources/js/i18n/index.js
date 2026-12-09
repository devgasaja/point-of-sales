import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import id from './locales/id.json';

// The `landing` namespace (public marketing pages) is ~85 KB of JSON per
// language and is only used by Pages/Public/* and Welcome. Loading it lazily
// keeps it out of the app entry chunk, which every authenticated page pays for.
const landingLoaders = {
    id: () => import('./locales/landing-id.json'),
};

const loadedLanding = new Set();

/**
 * Load the `landing` namespace for a language on demand.
 * Safe to call repeatedly; resolves immediately once loaded.
 */
export async function loadLandingNamespace(language) {
    const code = String(language || 'id').split('-')[0];
    const loader = landingLoaders[code] ?? landingLoaders.id;
    const key = landingLoaders[code] ? code : 'id';

    if (loadedLanding.has(key)) {
        return i18n;
    }

    const module = await loader();
    loadedLanding.add(key);
    i18n.addResourceBundle(key, 'landing', module.default ?? module, true, true);

    return i18n;
}

const resources = {
    id: { translation: id },
};

i18n.use(initReactI18next)
    .init({
        resources,
        // The app ships Bahasa Indonesia only. `t()` is kept as the single
        // central place for user-facing copy (easy to audit and to find), not as
        // a runtime language switch, so the locale is pinned here and detection
        // is disabled. Do not reintroduce `navigator` detection: it made panels
        // render half Indonesian, half English depending on browser settings.
        lng: 'id',
        fallbackLng: 'id',
        supportedLngs: ['id'],
        initImmediate: false,
        ns: ['translation', 'landing'],
        defaultNS: 'translation',
        interpolation: {
            escapeValue: false,
        },
        detection: false,
    });

// Kick off the landing bundle immediately: public pages render before any
// language change can happen, so waiting for an event would flash raw keys.
loadLandingNamespace('id').catch(() => {});

export default i18n;
