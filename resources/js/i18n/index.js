import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import id from './locales/id.json';
import en from './locales/en.json';

// The `landing` namespace (public marketing pages) is ~85 KB of JSON per
// language and is only used by Pages/Public/* and Welcome. Loading it lazily
// keeps it out of the app entry chunk, which every authenticated page pays for.
const landingLoaders = {
    id: () => import('./locales/landing-id.json'),
    en: () => import('./locales/landing-en.json'),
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
    en: { translation: en },
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'id',
        supportedLngs: ['id', 'en'],
        ns: ['translation', 'landing'],
        defaultNS: 'translation',
        interpolation: {
            escapeValue: false,
        },
        detection: {
            order: ['querystring', 'localStorage', 'navigator'],
            lookupQuerystring: 'lang',
            caches: ['localStorage'],
        },
    });

// Load the landing namespace whenever the language changes so public pages
// never render raw translation keys.
i18n.on('languageChanged', (language) => {
    loadLandingNamespace(language).catch(() => {});
});

loadLandingNamespace(i18n.language || 'id').catch(() => {});

export default i18n;

export const languages = [
    { code: 'id', name: 'Indonesia', nativeName: 'Indonesia' },
    { code: 'en', name: 'English', nativeName: 'English' },
];
