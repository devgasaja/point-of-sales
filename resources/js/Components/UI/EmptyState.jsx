import { IconInbox } from '@tabler/icons-react';
import Card from './Card';
import { cn } from './cn';

/**
 * `card` renders the empty state inside a <Card>, which is the standard way to
 * show "no data" for a list or table. Pages should use it instead of styling
 * the empty state by hand with card classes.
 */
export default function EmptyState({
    icon: Icon = IconInbox,
    title = 'Belum ada data',
    description,
    action,
    className,
    card = false,
    children,
}) {
    const body = (
        <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', !card && className)}>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <Icon size={24} aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
            {description ? <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p> : null}
            {children}
            {action ? <div className="mt-4">{action}</div> : null}
        </div>
    );

    if (card) {
        return <Card className={className}>{body}</Card>;
    }

    return body;
}
