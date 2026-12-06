import { createContext, useContext } from 'react';
import { cn } from './cn';

/**
 * Row density is shared through context so <Table density="sm"> compacts every
 * Td/Th underneath without touching the dozens of call sites.
 *
 * `md`  -> py-3 (default, comfortable for touch/till use)
 * `sm`  -> py-2 (dense lists, back-office grids)
 */
const DensityContext = createContext('md');

const cellDensity = {
    sm: { th: 'h-9 px-3', td: 'px-3 py-2' },
    md: { th: 'h-11 px-4', td: 'px-4 py-3' },
};

function Card({ icon, title, description, actions, className, children }) {
    return (
        <div
            className={cn(
                'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900',
                className,
            )}
        >
            {(title || description || actions) && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {icon}
                            {title}
                        </div>
                        {description ? (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
                        ) : null}
                    </div>
                    {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
                </div>
            )}
            {children}
        </div>
    );
}

function Root({ density = 'md', className, children }) {
    return (
        <DensityContext.Provider value={cellDensity[density] ? density : 'md'}>
            <div className="w-full overflow-x-auto">
                <table className={cn('w-full border-collapse text-sm', className)}>{children}</table>
            </div>
        </DensityContext.Provider>
    );
}

function Thead({ className, children }) {
    return (
        <thead className={cn('border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50', className)}>
            {children}
        </thead>
    );
}

function Tbody({ className, children }) {
    return (
        <tbody className={cn('divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900', className)}>
            {children}
        </tbody>
    );
}

function Tr({ className, children, ...props }) {
    return (
        <tr className={cn('transition hover:bg-slate-50 dark:hover:bg-slate-800/50', className)} {...props}>
            {children}
        </tr>
    );
}

function Th({ align = 'left', className, children, ...props }) {
    const density = cellDensity[useContext(DensityContext)];
    const alignment = { left: 'text-left', center: 'text-center', right: 'text-right' }[align];

    return (
        <th
            scope="col"
            className={cn(
                'align-middle font-medium text-slate-600 dark:text-slate-300',
                density.th,
                alignment,
                className,
            )}
            {...props}
        >
            {children}
        </th>
    );
}

function Td({ align = 'left', className, children, ...props }) {
    const density = cellDensity[useContext(DensityContext)];
    const alignment = { left: 'text-left', center: 'text-center', right: 'text-right' }[align];

    return (
        <td
            className={cn(
                'whitespace-nowrap align-middle text-slate-700 dark:text-slate-300',
                density.td,
                alignment,
                className,
            )}
            {...props}
        >
            {children}
        </td>
    );
}

function Empty({ colSpan, message, children }) {
    return (
        <tr>
            <td colSpan={colSpan}>
                <div className="flex min-h-40 items-center justify-center px-6 py-8 text-center dark:text-slate-400">
                    <div>
                        {children}
                        {message ? (
                            <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">{message}</div>
                        ) : null}
                    </div>
                </div>
            </td>
        </tr>
    );
}

const Table = Object.assign(Root, {
    Card,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    Empty,
});

export default Table;
