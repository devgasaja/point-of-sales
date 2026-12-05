<?php

namespace App\Support\Brand;

/**
 * Derives a full 50..950 colour ramp from a single base colour.
 *
 * The admin only ever picks one colour per role; every Tailwind shade the
 * app relies on (`bg-primary-600`, `text-primary-300`, ...) is generated
 * here so the UI cannot drift out of sync with the picker.
 */
class ColorPalette
{
    /** Tailwind-compatible shade stops used across the codebase. */
    public const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

    /**
     * Per-shade lightness targets, tuned so a mid-tone base reproduces the
     * familiar Tailwind ramp. Values are percentages in HSL space.
     */
    private const LIGHTNESS = [
        50 => 97.0,
        100 => 94.0,
        200 => 87.0,
        300 => 76.0,
        400 => 65.0,
        500 => 54.0,
        600 => 44.0,
        700 => 36.0,
        800 => 29.0,
        900 => 24.0,
        950 => 16.0,
    ];

    /**
     * Saturation multipliers, so near-greyscale brands stay greyscale
     * instead of turning vivid halfway down the ramp.
     */
    private const SATURATION = [
        50 => 1.0,
        100 => 1.0,
        200 => 0.95,
        300 => 0.9,
        400 => 0.88,
        500 => 0.86,
        600 => 0.84,
        700 => 0.8,
        800 => 0.76,
        900 => 0.72,
        950 => 0.68,
    ];

    /**
     * Normalise user input into `#rrggbb`, or null when unparseable.
     */
    public static function normalize(?string $hex): ?string
    {
        if ($hex === null) {
            return null;
        }

        $hex = strtolower(trim($hex));
        $hex = ltrim($hex, '#');

        if (preg_match('/^[0-9a-f]{3}$/', $hex) === 1) {
            $hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
        }

        if (preg_match('/^[0-9a-f]{6}$/', $hex) !== 1) {
            return null;
        }

        return '#'.$hex;
    }

    /**
     * Build the full ramp for a base colour.
     *
     * The 500 shade is pinned to the user's exact choice so what they pick in
     * the colour picker is literally what renders; the rest is derived.
     *
     * @return array<int, string> hex values keyed by shade
     */
    public static function ramp(string $baseHex): array
    {
        $base = static::normalize($baseHex) ?? '#4f46e5';

        [$hue, $saturation, $lightness] = static::hexToHsl($base);

        $ramp = [];

        foreach (self::SHADES as $shade) {
            if ($shade === 500) {
                $ramp[$shade] = $base;

                continue;
            }

            // Use the fixed lightness targets directly. Blending them with the
            // base colour's own lightness would compress the ramp into a
            // narrow band, leaving `bg-primary-50` almost identical to
            // `bg-primary-500` and defeating the point of a full palette.
            $ramp[$shade] = static::hslToHex(
                $hue,
                min(100.0, $saturation * self::SATURATION[$shade]),
                self::LIGHTNESS[$shade]
            );
        }

        return $ramp;
    }

    /**
     * Ramp expressed as space-separated RGB channels, ready for CSS
     * variables consumed by `rgb(var(--x) / <alpha-value>)`.
     *
     * @return array<int, string> e.g. [500 => '99 102 241']
     */
    public static function rgbChannels(string $baseHex): array
    {
        $channels = [];

        foreach (static::ramp($baseHex) as $shade => $hex) {
            [$r, $g, $b] = static::hexToRgb($hex);
            $channels[$shade] = $r.' '.$g.' '.$b;
        }

        return $channels;
    }

    /**
     * Pick readable foreground text for a background colour.
     *
     * Compares the actual contrast ratio of both candidates instead of
     * guessing from luminance alone: mid-tone brand colours (greens, cyans)
     * have luminance above the naive threshold yet still need dark text to
     * clear WCAG AA.
     */
    public static function contrastForeground(string $backgroundHex): string
    {
        $dark = '#0f172a';
        $light = '#ffffff';

        return static::contrastRatio($backgroundHex, $dark) >= static::contrastRatio($backgroundHex, $light)
            ? $dark
            : $light;
    }

    /**
     * WCAG 2.1 relative luminance of a colour.
     */
    public static function relativeLuminance(string $hex): float
    {
        [$r, $g, $b] = static::hexToRgb($hex);

        $channels = array_map(function (int $value): float {
            $srgb = $value / 255;

            return $srgb <= 0.03928
                ? $srgb / 12.92
                : (($srgb + 0.055) / 1.055) ** 2.4;
        }, [$r, $g, $b]);

        return 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];
    }

    /**
     * Contrast ratio between two colours (1.0 .. 21.0).
     */
    public static function contrastRatio(string $a, string $b): float
    {
        $la = static::relativeLuminance($a);
        $lb = static::relativeLuminance($b);

        return round((max($la, $lb) + 0.05) / (min($la, $lb) + 0.05), 2);
    }

    /**
     * @return array{0: int, 1: int, 2: int}
     */
    public static function hexToRgb(string $hex): array
    {
        $hex = ltrim((string) static::normalize($hex), '#');

        return [
            (int) hexdec(substr($hex, 0, 2)),
            (int) hexdec(substr($hex, 2, 2)),
            (int) hexdec(substr($hex, 4, 2)),
        ];
    }

    /**
     * @return array{0: float, 1: float, 2: float} hue 0-360, saturation/lightness 0-100
     */
    public static function hexToHsl(string $hex): array
    {
        [$r, $g, $b] = array_map(fn (int $v): float => $v / 255, static::hexToRgb($hex));

        $max = max($r, $g, $b);
        $min = min($r, $g, $b);
        $delta = $max - $min;

        $lightness = ($max + $min) / 2;

        if ($delta === 0.0) {
            return [0.0, 0.0, $lightness * 100];
        }

        $saturation = $lightness > 0.5
            ? $delta / (2 - $max - $min)
            : $delta / ($max + $min);

        $hue = match ($max) {
            $r => (($g - $b) / $delta) + ($g < $b ? 6 : 0),
            $g => (($b - $r) / $delta) + 2,
            default => (($r - $g) / $delta) + 4,
        };

        return [$hue * 60, $saturation * 100, $lightness * 100];
    }

    public static function hslToHex(float $hue, float $saturation, float $lightness): string
    {
        $hue = fmod(fmod($hue, 360) + 360, 360) / 360;
        $saturation = max(0.0, min(100.0, $saturation)) / 100;
        $lightness = max(0.0, min(100.0, $lightness)) / 100;

        if ($saturation === 0.0) {
            $channel = (int) round($lightness * 255);

            return sprintf('#%02x%02x%02x', $channel, $channel, $channel);
        }

        $q = $lightness < 0.5
            ? $lightness * (1 + $saturation)
            : $lightness + $saturation - ($lightness * $saturation);
        $p = 2 * $lightness - $q;

        $toChannel = function (float $t) use ($p, $q): int {
            if ($t < 0) {
                $t += 1;
            }
            if ($t > 1) {
                $t -= 1;
            }

            $value = match (true) {
                $t < 1 / 6 => $p + ($q - $p) * 6 * $t,
                $t < 1 / 2 => $q,
                $t < 2 / 3 => $p + ($q - $p) * (2 / 3 - $t) * 6,
                default => $p,
            };

            return (int) round(max(0.0, min(1.0, $value)) * 255);
        };

        return sprintf(
            '#%02x%02x%02x',
            $toChannel($hue + 1 / 3),
            $toChannel($hue),
            $toChannel($hue - 1 / 3)
        );
    }
}
