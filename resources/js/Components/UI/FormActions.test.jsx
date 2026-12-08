// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Button from './Button';
import FormActions from './FormActions';

describe('FormActions', () => {
    it('renders its actions in order, behind a divider', () => {
        render(
            <FormActions>
                <Button variant="secondary">Batal</Button>
                <Button type="submit">Simpan</Button>
            </FormActions>,
        );

        const actions = screen.getByRole('button', { name: 'Batal' }).parentElement;

        expect(actions).toHaveClass('border-t');
        expect(actions).toHaveClass('sm:justify-end');
        // Cancel first, submit last: the primary action sits where the eye
        // finishes, and on mobile it is reversed to the top for thumbs.
        expect(actions).toHaveClass('flex-col-reverse');
        expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
            'Batal',
            'Simpan',
        ]);
    });

    it('can split a destructive action to the far side', () => {
        render(
            <FormActions align="between">
                <Button variant="secondary">Batalkan perubahan</Button>
                <Button type="submit">Simpan</Button>
            </FormActions>,
        );

        expect(screen.getByRole('button', { name: 'Batalkan perubahan' }).parentElement).toHaveClass(
            'sm:justify-between',
        );
    });
});
