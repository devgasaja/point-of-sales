/**
 * Client-side colour helpers.
 *
 * These mirror App\Support\Brand\ColorPalette so the live preview in the
 * appearance tab matches exactly what the server will render after saving.
 */

const LIGHTNESS = {
    50: 97.0, 100: 94.0, 200: 87.0, 300: 76.0, 400: 65.0,
    500: 54.0, 600: 44.0, 700: 36.0, 800: 29.0, 900: 24.0, 950: 16.0,
};

const SATURATION = {
    50: 1.0, 100: 1.0, 200: 0.95, 300: 0.9, 400: 0.88, 500: 0.86,
    600: 0.84, 700: 0.8, 800: 0.76, 900: 0.72, 950: 0.68,
};

export const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

export function normalizeHex(hex) {
    if (!hex) return null;
    let value = String(hex).trim().toLowerCase().replace(/^#/, "");

    if (/^[0-9a-f]{3}$/.test(value)) {
        value = value.split("").map((c) => c + c).join("");
    }

    return /^[0-9a-f]{6}$/.test(value) ? `#${value}` : null;
}

function hexToRgb(hex) {
    const value = (normalizeHex(hex) ?? "#000000").slice(1);
    return [
        parseInt(value.slice(0, 2), 16),
        parseInt(value.slice(2, 4), 16),
        parseInt(value.slice(4, 6), 16),
    ];
}

function hexToHsl(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const lightness = (max + min) / 2;

    if (delta === 0) return [0, 0, lightness * 100];

    const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

    let hue;
    if (max === r) hue = (g - b) / delta + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;

    return [hue * 60, saturation * 100, lightness * 100];
}

function hslToHex(hue, saturation, lightness) {
    const h = (((hue % 360) + 360) % 360) / 360;
    const s = Math.max(0, Math.min(100, saturation)) / 100;
    const l = Math.max(0, Math.min(100, lightness)) / 100;

    if (s === 0) {
        const c = Math.round(l * 255);
        return `#${[c, c, c].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    }

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;

    const channel = (t) => {
        let temp = t;
        if (temp < 0) temp += 1;
        if (temp > 1) temp -= 1;

        let value;
        if (temp < 1 / 6) value = p + (q - p) * 6 * temp;
        else if (temp < 1 / 2) value = q;
        else if (temp < 2 / 3) value = p + (q - p) * (2 / 3 - temp) * 6;
        else value = p;

        return Math.round(Math.max(0, Math.min(1, value)) * 255);
    };

    const toHex = (v) => v.toString(16).padStart(2, "0");

    return `#${toHex(channel(h + 1 / 3))}${toHex(channel(h))}${toHex(channel(h - 1 / 3))}`;
}

/**
 * Build the 50..950 ramp for a base colour (500 is pinned to the input).
 */
export function buildRamp(baseHex) {
    const base = normalizeHex(baseHex) ?? "#4f46e5";
    const [hue, saturation] = hexToHsl(base);

    const ramp = {};

    SHADES.forEach((shade) => {
        ramp[shade] =
            shade === 500
                ? base
                : hslToHex(hue, Math.min(100, saturation * SATURATION[shade]), LIGHTNESS[shade]);
    });

    return ramp;
}

function luminance(hex) {
    const channels = hexToRgb(hex).map((v) => {
        const srgb = v / 255;
        return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(a, b) {
    const la = luminance(a);
    const lb = luminance(b);

    return Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100;
}

/**
 * Pick the readable foreground for a background colour, matching the server.
 */
export function contrastForeground(backgroundHex) {
    const dark = "#0f172a";
    const light = "#ffffff";

    return contrastRatio(backgroundHex, dark) >= contrastRatio(backgroundHex, light) ? dark : light;
}
