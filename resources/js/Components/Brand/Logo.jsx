import { usePage } from "@inertiajs/react";

const TONES = {
    brand: {
        symbol: "fill-primary-600 dark:fill-primary-400",
        wordmark: "text-slate-900 dark:text-white",
    },
    mono: {
        symbol: "fill-current",
        wordmark: "text-current",
    },
    white: {
        symbol: "fill-white",
        wordmark: "text-white",
    },
};

/**
 * Ambil profil toko dari shared props Inertia.
 * Semua logo & nama brand di aplikasi berasal dari sini (bukan hardcode).
 *
 * Brand settings (app_name, logo varian) diutamakan; storeProfile dipakai
 * sebagai fallback untuk instalasi lama yang belum mengisi brand.
 */
function useStoreProfile() {
    const { storeProfile, brand } = usePage().props;

    return {
        name: brand?.name?.trim() || storeProfile?.name?.trim() || "",
        logo: brand?.logo?.trim() || storeProfile?.logo?.trim() || "",
        logoDark: brand?.logo_dark?.trim() || "",
        logoMono: brand?.logo_mono?.trim() || "",
        initials: brand?.initials || "",
    };
}

/**
 * Inisial nama toko, dipakai saat logo belum diunggah.
 */
function initialsOf(name) {
    const words = name.split(/\s+/).filter(Boolean);
    if (words.length === 0) return "";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Ikon brand. Memakai logo toko bila tersedia, jika tidak tampil inisial nama toko.
 * Tidak pernah menampilkan logo bawaan aplikasi.
 */
export function BrandMark({ size = 32, tone = "brand", className = "" }) {
    const { name, logo, logoDark, logoMono, initials: brandInitials } = useStoreProfile();

    // Prefer the variant that suits the requested tone: mono logos print
    // cleanly on receipts, dark-mode logos on dark surfaces.
    const source =
        tone === "mono"
            ? logoMono || logo
            : tone === "white"
              ? logoMono || logo
              : logoDark || logo;

    if (source) {
        return (
            <img
                src={source}
                alt={name}
                width={size}
                height={size}
                style={{ width: size, height: size }}
                className={`shrink-0 rounded-lg object-contain ${className}`}
            />
        );
    }

    const initials = brandInitials || initialsOf(name);

    if (!initials) {
        return (
            <span
                role="img"
                aria-label={name || "Toko"}
                style={{ width: size, height: size }}
                className={`shrink-0 inline-block rounded-lg bg-primary-600 ${className}`}
            />
        );
    }

    return (
        <span
            role="img"
            aria-label={name}
            style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
            className={`shrink-0 inline-flex items-center justify-center rounded-lg bg-primary-600 font-bold text-white select-none ${className}`}
        >
            {initials}
        </span>
    );
}

/**
 * Logo lengkap: logo toko (atau inisial) + nama toko dari store profile.
 *
 * Props:
 * - `variant="full"` â†’ logo + nama toko
 * - `variant="mark"` â†’ logo/inisial saja
 */
export function BrandLogo({
    height = 44,
    tone = "brand",
    variant = "full",
    className = "",
}) {
    const { name, logo } = useStoreProfile();
    const colors = TONES[tone] ?? TONES.brand;

    if (variant === "mark") {
        return <BrandMark size={height} tone={tone} className={className} />;
    }

    return (
        <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
            <BrandMark size={height} tone={tone} />
            {name && (
                <span
                    className={`truncate font-bold leading-none ${colors.wordmark}`}
                    style={{ fontSize: Math.round(height * 0.5) }}
                >
                    {name}
                </span>
            )}
        </span>
    );
}

