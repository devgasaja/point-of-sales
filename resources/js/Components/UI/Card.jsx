import { cn } from './cn';

/**
 * Card padding presets.
 *
 * `compact` is the default: daily-use screens (lists, forms, settings) should
 * fit more content per screen. Use `comfortable` for detail/summary cards where
 * extra breathing room aids reading.
 */
const bodyDensity = {
    compact: 'px-4 py-4',
    comfortable: 'px-5 py-4',
};

const headerDensity = {
    compact: 'px-4 py-3',
    comfortable: 'px-5 py-4',
};

export default function Card({
    as: Component = 'div',
    title,
    description,
    icon,
    footer,
    density = 'compact',
    className,
    bodyClassName,
    children,
    ...props
}) {
    const hasHeader = Boolean(title || description || icon);

    return (
        <Component
            className={cn(
                'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900',
                className,
            )}
            {...props}
        >
            {hasHeader ? (
                <div
                    className={cn(
                        'flex items-start gap-3 border-b border-slate-200 dark:border-slate-800',
                        headerDensity[density] ?? headerDensity.compact,
                    )}
                >
                    {icon ? (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                            {icon}
                        </div>
                    ) : null}
                    <div className="min-w-0">
                        {title ? (
                            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
                        ) : null}
                        {description ? (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
                        ) : null}
                    </div>
                </div>
            ) : null}
            <div className={cn(bodyDensity[density] ?? bodyDensity.compact, bodyClassName)}>{children}</div>
            {footer ? (
                <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                    {footer}
                </div>
            ) : null}
        </Component>
    );
}
