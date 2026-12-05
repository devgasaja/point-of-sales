import { forwardRef } from 'react';
import { cn } from './cn';

/**
 * Visually hidden native file input.
 *
 * File pickers must be driven by a UI `Button` (raw button and input
 * elements are banned outside the UI layer), so this wraps the element and
 * exposes a ref the caller can click programmatically.
 */
const FileInput = forwardRef(function FileInput({ className, accept, onChange, ...props }, ref) {
    return (
        <input
            {...props}
            ref={ref}
            type="file"
            accept={accept}
            onChange={onChange}
            className={cn('sr-only', className)}
        />
    );
});

export default FileInput;
