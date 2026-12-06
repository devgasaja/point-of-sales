import { forwardRef } from 'react';
import { cn } from './cn';

/**
 * Visually hidden native file input.
 *
 * File pickers must be driven by a UI `Button` (raw button and input
 * elements are banned outside the UI layer), so this wraps the element and
 * exposes a ref the caller can click programmatically.
 *
 * Pass `overlay` when the input should instead cover its positioned parent
 * invisibly (so clicks land on the input itself, which is the only reliable
 * way to open the OS file dialog).
 */
const FileInput = forwardRef(function FileInput(
    { className, accept, onChange, overlay = false, ...props },
    ref,
) {
    return (
        <input
            {...props}
            ref={ref}
            type="file"
            accept={accept}
            onChange={onChange}
            className={cn(
                overlay ? 'absolute inset-0 h-full w-full cursor-pointer opacity-0' : 'sr-only',
                className,
            )}
        />
    );
});

export default FileInput;
