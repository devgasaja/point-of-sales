@php
    // All brand values come from Settings -> Profil Toko (white-label).
    $brand = app(\App\Services\Brand\BrandService::class);
    $brandData = $brand->toArray();
    $brandName = $brandData['name'];
    $brandTagline = $brandData['tagline'];
    $brandLogo = $brandData['logo'] ?? $brandData['favicon'];
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
    <meta name="theme-color" content="{{ $brandData['colors']['theme'] }}">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta property="og:site_name" content="{{ $brandName }}">
    <meta property="og:title" content="{{ $brandName }} — {{ $brandTagline }}">
    <meta property="og:description" content="{{ $brandTagline }}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="{{ url()->current() }}">
    <meta property="og:locale" content="{{ request('lang') === 'en' ? 'en_US' : 'id_ID' }}">
    <meta property="og:locale:alternate" content="{{ request('lang') === 'en' ? 'id_ID' : 'en_US' }}">
    <meta property="og:image" content="{{ $brandLogo ?? config('app.url').'/images/og-image.png' }}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $brandName }} — {{ $brandTagline }}">
    <meta name="twitter:description" content="{{ $brandTagline }}">
    <meta name="twitter:image" content="{{ $brandLogo ?? config('app.url').'/images/og-image.png' }}">
    @php
        $isPublicPage = request()->path() === '/' || request()->routeIs(
            'features.index',
            'documentation.index',
            'roadmap.index',
            'contributing.index',
        );
        $authorId = url('/') . '#publisher';
        $legalCompany = $brandData['legal']['company'] ?: $brandName;
    @endphp
    @if ($isPublicPage)
        <script type="application/ld+json">
            {!! json_encode([
                '@' . 'context' => 'https://schema.org',
                '@graph' => [
                    [
                        '@type' => 'WebSite',
                        '@id' => url('/') . '#website',
                        'name' => $brandName,
                        'url' => url('/'),
                        'inLanguage' => request('lang') === 'en' ? 'en' : 'id',
                        'publisher' => ['@id' => $authorId],
                    ],
                    [
                        '@type' => 'Organization',
                        '@id' => $authorId,
                        'name' => $legalCompany,
                        'url' => url('/'),
                        'logo' => $brandLogo,
                    ],
                    [
                        '@type' => 'SoftwareApplication',
                        'name' => $brandName,
                        'applicationCategory' => 'BusinessApplication',
                        'operatingSystem' => 'Web',
                        'url' => url('/'),
                        'publisher' => ['@id' => $authorId],
                        'offers' => [
                            '@type' => 'Offer',
                            'price' => '0',
                            'priceCurrency' => 'IDR',
                        ],
                    ],
                ],
            ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) !!}
        </script>
    @endif

    {{-- Brand assets: served from the configured logo, falling back to the
         bundled defaults when nothing has been uploaded yet. --}}
    <link rel="manifest" href="/manifest.json">
    <link rel="icon" href="{{ route('brand.icon', ['size' => '48']) }}" sizes="48x48">
    <link rel="icon" href="{{ route('brand.icon', ['size' => '32']) }}" sizes="32x32" type="image/png">
    <link rel="icon" href="{{ route('brand.icon', ['size' => '16']) }}" sizes="16x16" type="image/png">
    <link rel="apple-touch-icon" href="{{ route('brand.icon', ['size' => '180']) }}">

    <title data-inertia>{{ $brandName }}</title>

    <!-- Fonts - driven by Settings > Tampilan -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    @if ($fontUrl = $brand->googleFontsUrl())
        <link href="{{ $fontUrl }}" rel="stylesheet">
    @endif

    <!-- Scripts -->
    @routes
    @viteReactRefresh
    @vite('resources/js/app.jsx')
    @inertiaHead
    <style>
        {!! $brand->cssVariables() !!}

        body {
            font-family: var(--brand-font-body);
        }

        h1, h2, h3, h4, h5, h6, .font-heading {
            font-family: var(--brand-font-heading);
        }

        .font-mono, .receipt-mono {
            font-family: var(--brand-font-receipt);
        }
    </style>
    <style>
        body.dark {
            background-color: rgb(2 6 23);
        }

        body.light {
            background-color: rgb(248 250 252);
        }
    </style>
</head>

<body class="font-sans antialiased bg-slate-50 transition-colors duration-200" onload="setInitialTheme()">

    @inertia
    <script>
        function setInitialTheme() {
            const darkMode = localStorage.getItem('darkMode') === 'true';
            if (darkMode) {
                document.body.classList.add('dark');
                document.body.classList.remove('light');
            } else {
                document.body.classList.add('light');
                document.body.classList.remove('dark');
            }
        }
    </script>
</body>

</html>
