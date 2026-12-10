// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Button, { IconButton } from './Button';

describe('Button', () => {
    it('renders its label and defaults to type button', () => {
        render(<Button>Simpan</Button>);

        const button = screen.getByRole('button', { name: 'Simpan' });
        expect(button).toBeInTheDocument();
        expect(button).toHaveAttribute('type', 'button');
    });

    it('applies the danger variant', () => {
        render(<Button variant="danger">Hapus</Button>);

        expect(screen.getByRole('button', { name: 'Hapus' })).toHaveClass('bg-danger-600');
    });

    it('disables while loading', () => {
        render(<Button loading>Simpan</Button>);

        expect(screen.getByRole('button', { name: /simpan/i })).toBeDisabled();
        expect(screen.getByRole('button', { name: /simpan/i })).toHaveAttribute('aria-busy', 'true');
    });

    it('requires an accessible label on icon-only actions', () => {
        render(
            <IconButton label="Tutup">
                <span aria-hidden="true">x</span>
            </IconButton>,
        );

        expect(screen.getByRole('button', { name: 'Tutup' })).toBeInTheDocument();
    });

    it('renders as a link when given an as prop', () => {
        // The Cancel action used to be <Link className={buttonStyles(...)}>,
        // repeated 71 times. `as={Link}` keeps the look without the duplication,
        // and must not leak button-only attributes onto the anchor.
        render(
            <Button as="a" href="/kategori">
                Batal
            </Button>,
        );

        const link = screen.getByRole('link', { name: 'Batal' });
        expect(link).toHaveAttribute('href', '/kategori');
        expect(link).not.toHaveAttribute('type');
        expect(link).toHaveClass('inline-flex');
    });

    it('reads as clickable', () => {
        // `<button>` has no hand cursor by default, so every shared Button must
        // opt into one; disabled buttons keep the "not allowed" cursor.
        render(<Button>Simpan</Button>);

        expect(screen.getByRole('button', { name: 'Simpan' })).toHaveClass('cursor-pointer');
    });

    it('keeps a disabled link out of the tab order', () => {
        render(
            <Button as="a" href="/kategori" disabled>
                Batal
            </Button>,
        );

        expect(screen.getByRole('link', { name: 'Batal' })).toHaveAttribute(
            'aria-disabled',
            'true',
        );
    });
});