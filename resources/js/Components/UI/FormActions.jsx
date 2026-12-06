import { cn } from './cn';

/**
 * The one and only form footer.
 *
 * Every form ends the same way: a divider, then the actions pinned to the
 * right, with Cancel first and the submit button last. Before this component
 * existed the footer was copy-pasted into ten pages and drifted apart —
 * `pt-4` vs `pt-6`, `border-slate-100` vs `border-slate-200`, `mt-6` on some
 * and nothing on others, and Outlets even used a ghost Button for Cancel
 * while every other page used a secondary Link.
 *
 * Stacking: on small screens the buttons go full width with the submit on
 * top (`flex-col-reverse`), so the primary action stays closest to the
 * thumb. From `sm` up they sit in a single right-aligned row.
 */
export default function FormActions({ className, children, align = 'end' }) {
    return (
        <div
            className={cn(
                'flex flex-col-reverse gap-3 border-t border-slate-200 pt-4',
                'sm:flex-row sm:items-center',
                align === 'between' ? 'sm:justify-between' : 'sm:justify-end',
                'dark:border-slate-800',
                className,
            )}
        >
            {children}
        </div>
    );
}
