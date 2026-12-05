import { useMemo } from "react";
import { IconCheck, IconPalette } from "@tabler/icons-react";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import ColorInput from "@/Components/UI/ColorInput";
import Button from "@/Components/UI/Button";
import { buildRamp, contrastForeground, contrastRatio, normalizeHex, SHADES } from "@/Utils/colorPalette";

/**
 * Colour picker with ready-made presets, a live shade ramp and an
 * accessibility warning when contrast against the accent/foreground is poor.
 */
export default function BrandColorPicker({
    label,
    hint,
    value,
    onChange,
    presets = {},
    previewLabel = "Contoh tombol",
}) {
    const ramp = useMemo(() => buildRamp(value), [value]);
    const foreground = useMemo(() => contrastForeground(value), [value]);
    const ratio = useMemo(() => contrastRatio(value, foreground), [value, foreground]);

    return (
        <div className="space-y-3">
            <Field label={label} hint={hint}>
                <div className="flex items-center gap-2">
                    <ColorInput
                        value={normalizeHex(value) ?? "#4f46e5"}
                        onChange={(e) => onChange(e.target.value)}
                        aria-label={`${label} - pemilih warna`}
                    />
                    <Input
                        value={value ?? ""}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="#4f46e5"
                        className="max-w-[10rem] font-mono uppercase"
                    />
                    <span
                        className="hidden items-center rounded-lg px-3 py-2 text-xs font-semibold sm:inline-flex"
                        style={{ backgroundColor: normalizeHex(value) ?? "#4f46e5", color: foreground }}
                    >
                        {previewLabel}
                    </span>
                </div>
            </Field>

            {/* Preset swatches */}
            {Object.keys(presets).length > 0 && (
                <div>
                    <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        Preset warna populer
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(presets).map(([key, preset]) => {
                            const active = normalizeHex(value) === normalizeHex(preset.primary);

                            return (
                                <Button
                                    key={key}
                                    type="button"
                                    variant="ghost"
                                    iconOnly
                                    size="sm"
                                    title={preset.label}
                                    onClick={() => onChange(preset.primary)}
                                    style={{ backgroundColor: preset.primary }}
                                    className={`h-8 w-8 rounded-full ring-2 ${
                                        active
                                            ? "scale-110 ring-slate-900 dark:ring-white"
                                            : "ring-transparent hover:scale-105"
                                    }`}
                                    aria-label={`Gunakan warna ${preset.label}`}
                                >
                                    {active && (
                                        <IconCheck size={16} className="text-white" strokeWidth={3} />
                                    )}
                                </Button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Live ramp */}
            <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <IconPalette size={14} />
                    Turunan warna otomatis (50-950)
                </p>
                <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-slate-700">
                    {SHADES.map((shade) => (
                        <div
                            key={shade}
                            className="flex h-9 flex-1 items-center justify-center text-[10px] font-medium"
                            style={{
                                backgroundColor: ramp[shade],
                                color: contrastForeground(ramp[shade]),
                            }}
                            title={`primary-${shade} ${ramp[shade]}`}
                        >
                            {shade}
                        </div>
                    ))}
                </div>
            </div>

            <p
                className={`text-xs ${
                    ratio >= 4.5 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
                }`}
            >
                Kontras teks otomatis: {foreground} ({ratio}:1)
                {ratio >= 4.5 ? " — lolos WCAG AA." : " — di bawah WCAG AA, pertimbangkan warna lain."}
            </p>
        </div>
    );
}
