import { Head } from "@inertiajs/react";
import { useTranslation } from "react-i18next";

/**
 * The public site ships Bahasa Indonesia only, so there is one canonical URL
 * and one hreflang. The previous `?lang=en` alternates advertised a locale the
 * app no longer serves.
 */
export default function PublicSeo({ titleKey, descriptionKey, path = "/" }) {
    const { t } = useTranslation("landing");
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const base = `${origin}${path}`;
    const title = t(titleKey);
    const description = t(descriptionKey);

    return (
        <Head>
            <title>{title}</title>
            <meta head-key="description" name="description" content={description} />
            <meta head-key="og:locale" property="og:locale" content="id_ID" />
            <link head-key="canonical" rel="canonical" href={base} />
            <link head-key="alternate-id" rel="alternate" hrefLang="id" href={base} />
            <link head-key="alternate-default" rel="alternate" hrefLang="x-default" href={base} />
        </Head>
    );
}