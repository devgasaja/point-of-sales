import { cn } from './cn';

/**
 * Page-level heading. One per page, always rendered through this component so
 * every screen shares the same size, spacing and action placement.
 *
 * `breadcrumbs` is optional and intentionally compact: `[{ label, href }]`.
 */
export default function PageHeader({ title, description, actions, breadcrumbs, className, children }) {
    return (
        <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
            <div className="min-w-0">
                {breadcrumbs?.length ? (
                    <nav aria-label="Breadcrumb" className="mb-1">
                        <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            {breadcrumbs.map((crumb, index) => (
                                <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
                                    {index > 0 ? <span aria-hidden="true">/</span> : null}
                                    {crumb.href ? (
                                        <a
                                            href={crumb.href}
                                            className="rounded transition hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:text-primary-400"
                                        >
                                            {crumb.label}
                                        </a>
                                    ) : (
                                        <span className="text-slate-700 dark:text-slate-200">{crumb.label}</span>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </nav>
                ) : null}
                <h1 className="truncate text-xl font-semibold text-slate-900 dark:text-white">{title}</h1>
                {description ? (
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                ) : null}
                {children}
            </div>
            {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
    );
}

