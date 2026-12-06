import { forwardRef, useRef, useState } from 'react';
import { IconPaperclip, IconX } from '@tabler/icons-react';
import { cn } from './cn';
import Button from './Button';
import FileInput from './FileInput';

/**
 * Kotak pemilih berkas dengan tampilan sendiri.
 *
 * `<input type="file">` mentah selalu dirender browser dengan tombol
 * "Choose File" dan nama berkas berbahasa Inggris, dan gayanya nyaris tidak
 * bisa ditimpa CSS. Karena itu input aslinya disembunyikan (`FileInput`) dan
 * seluruh tampilan digambar ulang di sini: tombol berbahasa Indonesia plus
 * nama berkas yang sudah dipilih.
 *
 * Dipakai lewat `Field`, jadi `id`/`invalid`/`aria-describedby` dari Field
 * otomatis sampai ke elemen yang bisa difokus.
 */
const FilePicker = forwardRef(function FilePicker(
    {
        id,
        name,
        accept,
        onChange,
        invalid = false,
        buttonLabel = 'Pilih Berkas',
        emptyLabel = 'Belum ada berkas dipilih',
        hint,
        className,
        disabled = false,
        ...props
    },
    ref,
) {
    const innerRef = useRef(null);
    const [fileName, setFileName] = useState('');

    const setRefs = (node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    };

    const handleChange = (event) => {
        setFileName(event.target.files?.[0]?.name ?? '');
        onChange?.(event);
    };

    const clear = (event) => {
        // Jangan biarkan klik tombol batal diteruskan ke <label> (memicu dialog lagi).
        event.preventDefault();
        event.stopPropagation();
        if (innerRef.current) innerRef.current.value = '';
        setFileName('');
        onChange?.({ target: { files: [], value: '' }, currentTarget: { files: [], value: '' } });
    };

    return (
        <div className={cn('space-y-1', className)}>
            {/*
             * Kotak ini hanya <div>. Jangan pakai <label> di sini: `Field` sudah
             * membuat <label for> untuk input ini, dan label kedua membuat klik
             * diabaikan karena dianggap ambigu. Sebagai gantinya input asli
             * ditumpuk transparan menutupi seluruh kotak, jadi klik jatuh
             * langsung ke input — tidak perlu meneruskan klik secara programatik
             * (yang juga diblokir Chrome karena bukan gestur pengguna).
             */}
            <div
                className={cn(
                    'relative flex h-11 w-full items-center gap-2 rounded-lg border bg-white px-3 text-sm shadow-sm transition',
                    'has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary-500/30',
                    'dark:bg-slate-900',
                    invalid
                        ? 'border-danger-400 dark:border-danger-500'
                        : 'border-slate-300 hover:border-primary-400 dark:border-slate-700 dark:hover:border-primary-600',
                    disabled && 'bg-slate-50 dark:bg-slate-900/60',
                )}
            >
                <span
                    className={cn(
                        'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
                        'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300',
                        disabled && 'text-slate-400 dark:text-slate-500',
                    )}
                >
                    <IconPaperclip size={14} aria-hidden="true" />
                    {buttonLabel}
                </span>

                <span
                    className={cn(
                        'min-w-0 flex-1 truncate',
                        fileName
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-slate-400 dark:text-slate-500',
                    )}
                    title={fileName || undefined}
                >
                    {fileName || emptyLabel}
                </span>

                {fileName ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label="Batalkan berkas yang dipilih"
                        onClick={clear}
                        className="relative z-10 shrink-0"
                    >
                        <IconX size={14} aria-hidden="true" />
                    </Button>
                ) : null}

                {/*
                 * Input asli ditumpuk transparan menutupi seluruh kotak: tak
                 * terlihat, tapi klik dan Tab/Enter mendarat langsung di input
                 * sehingga browser membuka dialog tanpa rekayasa JavaScript.
                 */}
                <FileInput
                    {...props}
                    overlay
                    ref={setRefs}
                    id={id}
                    name={name}
                    accept={accept}
                    disabled={disabled}
                    onChange={handleChange}
                    aria-invalid={invalid || undefined}
                />
            </div>

            {hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
        </div>
    );
});

export default FilePicker;
