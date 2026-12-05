<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Services\Brand\BrandService;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

/**
 * Serves favicons and PWA icons generated from the configured brand logo.
 *
 * Without this, a white-labelled install would keep showing the bundled
 * default icon in browser tabs, bookmarks and home-screen shortcuts even
 * after the admin uploads their own logo.
 */
class BrandIconController extends Controller
{
    /** Supported icon sizes and their square dimensions. */
    private const SIZES = [
        '16' => 16,
        '32' => 32,
        '48' => 48,
        '180' => 180,
        '192' => 192,
        '512' => 512,
    ];

    public function __construct(private readonly BrandService $brand) {}

    /**
     * GET /brand/icon/{size}.png
     */
    public function icon(string $size): Response
    {
        $pixels = self::SIZES[$size] ?? null;

        abort_if($pixels === null, 404);

        $source = $this->brand->get('favicon') ?: $this->brand->get('store_logo');

        return response($this->render($source, $pixels), 200, [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    /**
     * GET /manifest.json
     *
     * Generated rather than static so the installed app carries the
     * configured name, colours and icon.
     */
    public function manifest(): Response
    {
        $brand = $this->brand->toArray();

        $manifest = [
            'name' => $brand['name'],
            'short_name' => mb_substr($brand['name'], 0, 12),
            'description' => $brand['tagline'] ?: $brand['name'],
            'start_url' => '/',
            'display' => 'standalone',
            'background_color' => '#ffffff',
            'theme_color' => $brand['colors']['theme'],
            'orientation' => 'any',
            'icons' => [
                ['src' => route('brand.icon', ['size' => '192']), 'sizes' => '192x192', 'type' => 'image/png'],
                ['src' => route('brand.icon', ['size' => '512']), 'sizes' => '512x512', 'type' => 'image/png'],
                [
                    'src' => route('brand.icon', ['size' => '512']),
                    'sizes' => '512x512',
                    'type' => 'image/png',
                    'purpose' => 'maskable',
                ],
            ],
            'categories' => ['business', 'finance'],
            'lang' => $brand['regional']['locale'] === 'en' ? 'en-US' : 'id-ID',
        ];

        return response(json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), 200, [
            'Content-Type' => 'application/manifest+json',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    /**
     * Rasterise the logo to a square PNG, or fall back to the bundled icon.
     *
     * The generated PNG is written to the public disk and only its *path* is
     * cached: caching raw image bytes would fail on database/file cache
     * stores that expect UTF-8 text.
     */
    private function render(?string $path, int $pixels): string
    {
        $disk = Storage::disk('public');
        $relative = 'brand-icons/'.md5(($path ?? 'default').'|'.$pixels)."-{$pixels}.png";

        $cached = Cache::get('brand-icon:'.$relative);

        if ($cached === true && $disk->exists($relative)) {
            $contents = $disk->get($relative);

            if ($contents !== null) {
                return $contents;
            }
        }

        $png = $this->generate($path, $pixels);

        $disk->put($relative, $png);
        Cache::put('brand-icon:'.$relative, true, now()->addDay());

        return $png;
    }

    /**
     * Produce the PNG bytes for a logo at the requested size.
     */
    private function generate(?string $path, int $pixels): string
    {
        $absolute = $this->absolutePath($path);

        if ($absolute === null || ! function_exists('imagecreatefromstring')) {
            return $this->fallback($pixels);
        }

        $contents = @file_get_contents($absolute);

        if ($contents === false) {
            return $this->fallback($pixels);
        }

        $source = @imagecreatefromstring($contents);

        if ($source === false) {
            return $this->fallback($pixels);
        }

        return $this->resizeToSquare($source, $pixels);
    }

    /**
     * Map a stored setting value to an absolute filesystem path.
     */
    private function absolutePath(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            $base = rtrim((string) config('app.url'), '/');

            if (! str_starts_with($path, $base)) {
                return null;
            }

            $path = substr($path, strlen($base));
        }

        if (str_starts_with($path, '/storage/')) {
            $path = substr($path, strlen('/storage/'));
        } elseif (str_starts_with($path, '/')) {
            return public_path(ltrim($path, '/'));
        }

        return Storage::disk('public')->exists($path)
            ? Storage::disk('public')->path($path)
            : null;
    }

    /**
     * Fit the logo into a transparent square canvas, preserving aspect ratio.
     */
    private function resizeToSquare(\GdImage $source, int $pixels): string
    {
        $width = imagesx($source);
        $height = imagesy($source);

        $canvas = imagecreatetruecolor($pixels, $pixels);
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 0, 0, 0, 127));

        $scale = min($pixels / max($width, 1), $pixels / max($height, 1));
        $targetWidth = max(1, (int) round($width * $scale));
        $targetHeight = max(1, (int) round($height * $scale));

        imagecopyresampled(
            $canvas,
            $source,
            (int) (($pixels - $targetWidth) / 2),
            (int) (($pixels - $targetHeight) / 2),
            0,
            0,
            $targetWidth,
            $targetHeight,
            $width,
            $height
        );

        ob_start();
        imagepng($canvas);
        $png = (string) ob_get_clean();

        imagedestroy($canvas);
        imagedestroy($source);

        return $png;
    }

    /**
     * Bundled icon used when no brand logo exists or GD cannot read it.
     */
    private function fallback(int $pixels): string
    {
        $candidates = [
            public_path("images/icon-{$pixels}.png"),
            public_path('images/icon-192.png'),
            public_path('favicon-48.png'),
        ];

        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                $contents = @file_get_contents($candidate);

                if ($contents !== false) {
                    return $contents;
                }
            }
        }

        // Last resort: a 1x1 transparent PNG so the route never 500s.
        return (string) base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        );
    }
}
