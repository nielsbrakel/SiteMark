import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../../tests/unit/axe';
import { Fold } from './Fold';

const form = (startsOpen?: boolean) => (
  <Fold label="Add pattern" {...(startsOpen !== undefined && { startsOpen })}>
    <input aria-label="Pattern" />
  </Fold>
);
const details = () => screen.getByText('Add pattern').closest('details');

describe('REQ-OPT-002 a form stays folded until it is needed (D-308)', () => {
  it('is closed behind its label, and opens on demand', () => {
    render(form());
    expect(details()).not.toHaveAttribute('open');
    expect(screen.getByLabelText('Pattern')).not.toBeVisible();
    fireEvent.click(screen.getByText('Add pattern'));
    expect(screen.getByLabelText('Pattern')).toBeVisible();
  });

  it('starts open where it is the first thing to do, and then stays as the user left it', () => {
    const { rerender } = render(form(true));
    expect(screen.getByLabelText('Pattern')).toBeVisible();
    rerender(form(false));
    expect(screen.getByLabelText('Pattern')).toBeVisible();
  });

  it('has no axe violations', async () => {
    const { container } = render(form(true));
    expect(await axeViolations(container)).toEqual([]);
  });
});
