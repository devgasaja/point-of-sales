import { cn } from './cn';

/**
 * Small uppercase label used to group fields inside a card or form.
 * Keeps section headings visually quieter than Card titles.
 */
export default function SectionTitle({ as: Component = 'h3', description, actions, className, children }) {
    return (
        <div className={cn('flex items-end justify-between gap-3', className)}>
            <div className="min-w-0">
                <Component className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {children}
                </Component>
                {description ? (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
                ) : null}
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
    );
}
