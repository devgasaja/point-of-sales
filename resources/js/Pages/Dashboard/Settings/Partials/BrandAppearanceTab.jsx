import { useMemo } from 'react';
import { IconAdjustments, IconTypography, IconPhoto, IconPalette } from '@tabler/icons-react';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Select from '@/Components/UI/Select';
import Button from '@/Components/UI/Button';
import ColorInput from '@/Components/UI/ColorInput';
import BrandColorPicker from '@/Components/Settings/BrandColorPicker';
import BrandImageField from '@/Components/Settings/BrandImageField';
import { buildRamp, contrastForeground } from '@/Utils/colorPalette';

/**
 * Appearance tab: brand colours, logos and typography.
 *
 * Every value here is written to global settings and consumed through
 * BrandService, so no file has to be edited to rebrand the app.
 */
export default function BrandAppearanceTab({
    data,
    setData,
    errors,
    presets = {},
    fontOptions = {},
    brand,
}) {
    const primaryRamp = useMemo(() => buildRamp(data.primary_color), [data.primary_color]);
    const accentRamp = useMemo(() => buildRamp(data.accent_color), [data.accent_color]);
    const onPrimary = useMemo(
        () => data.on_primary_color || contrastForeground(data.primary_color),
        [data.on_primary_color, data.primary_color],
    );

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-8">
                <ColourSection
                    data={data}
                    setData={setData}
                    errors={errors}
                    presets={presets}
                    onPrimary={onPrimary}
                />
                <LogoSection data={data} setData={setData} errors={errors} brand={brand} />
                <TypographySection data={data} setData={setData} fontOptions={fontOptions} />
            </div>

            <BrandPreview
                name={data.app_name}
                tagline={data.tagline}
                primaryRamp={primaryRamp}
                accentRamp={accentRamp}
                onPrimary={onPrimary}
                headingFont={data.heading_font}
                bodyFont={data.body_font}
                logoPreview={data.store_logo instanceof File ? null : brand?.logo}
            />
        </div>
    );
}

/**
 * Brand colours: primary, accent, foreground and theme colour.
 */
function ColourSection({ data, setData, errors, presets, onPrimary }) {
    return (
        <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <IconPalette size={18} />
                Warna Brand
            </h3>

            <BrandColorPicker
                label="Warna Primer"
                hint="Dipakai untuk tombol, menu aktif dan tautan. 11 turunan warna dibuat otomatis."
                value={data.primary_color}
                onChange={(v) => setData('primary_color', v)}
                presets={presets}
                previewLabel="Tombol"
            />
            {errors.primary_color && (
                <p className="text-xs text-rose-600">{errors.primary_color}</p>
            )}

            <BrandColorPicker
                label="Warna Aksen"
                hint="Dipakai untuk sorotan sekunder, badge dan grafik."
                value={data.accent_color}
                onChange={(v) => setData('accent_color', v)}
                previewLabel="Aksen"
            />

            <Field
                label="Warna teks di atas warna primer"
                hint="Kosongkan untuk memilih otomatis berdasarkan kontras (disarankan)."
            >
                <div className="flex items-center gap-2">
                    <ColorInput
                        value={onPrimary}
                        onChange={(e) => setData('on_primary_color', e.target.value)}
                        aria-label="Warna teks di atas warna primer"
                    />
                    <Input
                        value={data.on_primary_color || ''}
                        onChange={(e) => setData('on_primary_color', e.target.value)}
                        placeholder="Otomatis"
                        className="max-w-[10rem] font-mono uppercase"
                    />
                    {data.on_primary_color && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setData('on_primary_color', '')}
                        >
                            Otomatis
                        </Button>
                    )}
                </div>
            </Field>

            <Field
                label="Warna tema browser (theme-color)"
                hint="Warna address bar browser & PWA. Kosongkan untuk mengikuti warna primer."
            >
                <div className="flex items-center gap-2">
                    <ColorInput
                        value={data.theme_color || data.primary_color}
                        onChange={(e) => setData('theme_color', e.target.value)}
                        aria-label="Warna tema browser"
                    />
                    <Input
                        value={data.theme_color || ''}
                        onChange={(e) => setData('theme_color', e.target.value)}
                        placeholder="Ikut warna primer"
                        className="max-w-[10rem] font-mono uppercase"
                    />
                </div>
            </Field>
        </section>
    );
}

/**
 * Logo slots. The main logo drives the auto-generated favicon/PWA icons.
 */
function LogoSection({ data, setData, errors, brand }) {
    return (
        <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <IconPhoto size={18} />
                Logo & Ikon
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
                Cukup unggah satu logo utama. Favicon, ikon PWA (192/512) dan apple-touch-icon
                dibuat otomatis dari logo tersebut.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
                <BrandImageField
                    label="Logo utama"
                    hint="PNG/SVG transparan, minimal 512x512 px."
                    value={data.store_logo}
                    existingUrl={brand?.logo}
                    onChange={(file) => setData('store_logo', file)}
                    onRemove={() => setData('remove_store_logo', true)}
                    error={errors.store_logo}
                />
                <BrandImageField
                    label="Logo mode gelap (opsional)"
                    hint="Dipakai saat tema gelap aktif."
                    value={data.logo_dark}
                    existingUrl={brand?.logo_dark}
                    onChange={(file) => setData('logo_dark', file)}
                    onRemove={() => setData('remove_logo_dark', true)}
                    error={errors.logo_dark}
                />
                <BrandImageField
                    label="Logo monokrom (opsional)"
                    hint="Untuk struk thermal hitam-putih."
                    value={data.logo_mono}
                    existingUrl={brand?.logo_mono}
                    onChange={(file) => setData('logo_mono', file)}
                    onRemove={() => setData('remove_logo_mono', true)}
                    error={errors.logo_mono}
                />
                <BrandImageField
                    label="Favicon kustom (opsional)"
                    hint="Kosongkan untuk memakai logo utama."
                    value={data.favicon}
                    existingUrl={brand?.favicon}
                    onChange={(file) => setData('favicon', file)}
                    onRemove={() => setData('remove_favicon', true)}
                    square
                    error={errors.favicon}
                />
            </div>
        </section>
    );
}

/**
 * Font choices for headings, body and receipts.
 */
function TypographySection({ data, setData, fontOptions }) {
    const options = Object.entries(fontOptions);

    return (
        <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <IconTypography size={18} />
                Tipografi
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Font judul">
                    <Select
                        value={data.heading_font}
                        onChange={(e) => setData('heading_font', e.target.value)}
                    >
                        {options.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label="Font isi">
                    <Select
                        value={data.body_font}
                        onChange={(e) => setData('body_font', e.target.value)}
                    >
                        {options.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label="Font struk">
                    <Select
                        value={data.receipt_font}
                        onChange={(e) => setData('receipt_font', e.target.value)}
                    >
                        {options.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label="Ukuran teks dasar">
                    <Select
                        value={data.font_scale}
                        onChange={(e) => setData('font_scale', e.target.value)}
                    >
                        <option value="compact">Kompak</option>
                        <option value="normal">Normal</option>
                        <option value="large">Besar</option>
                    </Select>
                </Field>
            </div>
        </section>
    );
}

/**
 * Live preview of the palette on representative UI elements.
 */
function BrandPreview({
    name,
    tagline,
    primaryRamp,
    accentRamp,
    onPrimary,
    headingFont,
    bodyFont,
    logoPreview,
}) {
    return (
        <section className="self-start rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <IconAdjustments size={14} />
                Pratinjau langsung
            </h4>

            <div className="rounded-lg bg-white p-4 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-2.5">
                    {logoPreview ? (
                        <img
                            src={logoPreview}
                            alt={name}
                            className="h-9 w-9 rounded-lg object-contain"
                        />
                    ) : (
                        <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold"
                            style={{ backgroundColor: primaryRamp[600], color: onPrimary }}
                        >
                            {(name || 'Toko').slice(0, 2).toUpperCase()}
                        </span>
                    )}
                    <div className="min-w-0">
                        <p
                            className="truncate text-sm font-bold text-slate-900 dark:text-white"
                            style={{ fontFamily: headingFont }}
                        >
                            {name || 'Nama Aplikasi'}
                        </p>
                        <p
                            className="truncate text-xs text-slate-500 dark:text-slate-400"
                            style={{ fontFamily: bodyFont }}
                        >
                            {tagline || 'Tagline aplikasi'}
                        </p>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                        style={{ backgroundColor: primaryRamp[600], color: onPrimary }}
                    >
                        Tombol Utama
                    </span>
                    <span
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                        style={{ backgroundColor: primaryRamp[100], color: primaryRamp[700] }}
                    >
                        Sekunder
                    </span>
                    <span
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                        style={{ backgroundColor: accentRamp[100], color: accentRamp[700] }}
                    >
                        Aksen
                    </span>
                </div>

                <div className="mt-3 flex gap-1">
                    {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((shade) => (
                        <span
                            key={shade}
                            className="h-2 flex-1 rounded-sm"
                            style={{ backgroundColor: primaryRamp[shade] }}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
