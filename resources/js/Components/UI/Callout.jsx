import { cn } from './cn';

/**
 * Inline panel for contextual messages (info, success, warning, danger).
 *
 * Exists so pages stop hand-rolling `border border-amber-200 bg-amber-50 ...`
 * blocks, which produced a dozen slightly different variants. Use this instead
 * of a manual Card whenever the panel communicates a state.
 */
const tones = {
    info: 'border-primary-200 bg-primary-50 text-primary-800 dark:border-primary-800 dark:bg-primary-950/30 dark:text-primary-200',
    success:
        'border-success-200 bg-success-50 text-success-800 dark:border-success-800 dark:bg-success-950/30 dark:text-success-200',
    warning:
        'border-warning-200 bg-warning-50 text-warning-800 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-200',
    danger: 'border-danger-200 bg-danger-50 text-danger-800 dark:border-danger-800 dark:bg-danger-950/30 dark:text-danger-200',
    neutral: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200',
};

export default function Callout({ tone = 'info', title, icon, actions, className, children }) {
    return (
        <div
            role={tone === 'danger' ? 'alert' : 'status'}
            className={cn('flex items-start gap-3 rounded-lg border px-4 py-3 text-sm', tones[tone] ?? tones.info, className)}
        >
            {icon ? <div className="mt-0.5 shrink-0">{icon}</div> : null}
            <div className="min-w-0 flex-1">
                {title ? <p className="font-semibold">{title}</p> : null}
                {children ? <div className={cn(title && 'mt-1')}>{children}</div> : null}
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
    );
}
