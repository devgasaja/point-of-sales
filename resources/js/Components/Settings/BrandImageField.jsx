import { useEffect, useRef, useState } from "react";
import { IconPhoto, IconTrash, IconUpload } from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import FileInput from "@/Components/UI/FileInput";

/**
 * Reusable image slot: preview, upload and remove.
 *
 * `value` is either an existing URL (from settings) or a freshly chosen File.
 * Removal is reported separately so the server can delete the stored file.
 */
export default function BrandImageField({
    label,
    hint,
    value,
    existingUrl,
    onChange,
    onRemove,
    accept = "image/png,image/jpeg,image/webp,image/svg+xml",
    square = false,
    error,
}) {
    const [preview, setPreview] = useState(existingUrl || null);
    const objectUrlRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        // Prefer a local blob preview for freshly chosen files.
        if (value instanceof File) {
            const url = URL.createObjectURL(value);
            objectUrlRef.current = url;
            setPreview(url);

            return () => {
                URL.revokeObjectURL(url);
                objectUrlRef.current = null;
            };
        }

        setPreview(existingUrl || null);

        return undefined;
    }, [value, existingUrl]);

    return (
        <div>
            <p className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
            {hint && <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}

            <div className="flex items-center gap-3">
                <div
                    className={`flex items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800 ${
                        square ? "h-16 w-16" : "h-16 w-32"
                    }`}
                >
                    {preview ? (
                        <img src={preview} alt={label} className="h-full w-full object-contain" />
                    ) : (
                        <IconPhoto size={24} className="text-slate-400" />
                    )}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="justify-start"
                    >
                        <IconUpload size={14} />
                        Pilih gambar
                    </Button>
                    <FileInput
                        ref={fileInputRef}
                        accept={accept}
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onChange(file);
                            e.target.value = "";
                        }}
                    />

                    {(preview || value) && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                onChange(null);
                                onRemove?.();
                                setPreview(null);
                            }}
                            className="justify-start text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                            <IconTrash size={14} />
                            Hapus
                        </Button>
                    )}
                </div>
            </div>

            {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}
