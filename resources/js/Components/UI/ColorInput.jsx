import { cn } from './cn';

/**
 * Native colour swatch input.
 *
 * Wrapped in the UI layer because the architecture test forbids raw
 * `<input>` elements in pages/components, and the colour swatch needs a
 * fixed square size that `Input` does not provide.
 */
export default function ColorInput({ className, invalid = false, ...props }) {
    return (
        <input
            {...props}
            type="color"
            aria-invalid={invalid || undefined}
            className={cn(
                'h-10 w-14 shrink-0 cursor-pointer rounded-lg border bg-white p-1 transition focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:bg-slate-900',
                invalid ? 'border-danger-400 dark:border-danger-500' : 'border-slate-300 dark:border-slate-700',
                className,
            )}
        />
    );
}
