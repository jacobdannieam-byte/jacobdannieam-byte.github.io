import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

describe('TC-UNIT-05 & TC-UNIT-06: Portfolio UI interactions & reduced-motion accessibility', () => {
  it('filters Bento grid cards (6 -> 3 -> 2 -> 1), opens ProjectModal, and closes with Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getAllByTestId('project-card')).toHaveLength(6);

    const filterGroup = within(screen.getByRole('group', { name: /Filter projects by discipline/i }));

    await user.click(filterGroup.getByRole('button', { name: /Aerospace & Fluid Physics/i }));
    expect(screen.getAllByTestId('project-card')).toHaveLength(3);

    await user.click(filterGroup.getByRole('button', { name: /Autonomy & Simulation/i }));
    expect(screen.getAllByTestId('project-card')).toHaveLength(2);

    await user.click(filterGroup.getByRole('button', { name: /Systems & Hardware/i }));
    expect(screen.getAllByTestId('project-card')).toHaveLength(1);

    await user.click(filterGroup.getByRole('button', { name: /^All\b/i }));
    expect(screen.getAllByTestId('project-card')).toHaveLength(6);

    // Open modal on first project card
    await user.click(screen.getByText(/1D Hypersonic Post-Shock Relaxation Solver/i));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: /Problem Statement/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open and close Ctrl+K Command Palette
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: /Mission Command Palette/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Mission Command Palette/i })).not.toBeInTheDocument();
  });

  it('renders static layer toggle when prefers-reduced-motion: reduce is active', async () => {
    const user = userEvent.setup();
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      render(<App />);
      const toggleBtn = screen.getByRole('button', { name: /Switch View/i });
      expect(toggleBtn).toHaveTextContent(/Matte Carbon/i);
      await user.click(toggleBtn);
      expect(toggleBtn).toHaveTextContent(/Schlieren X-Ray/i);
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});
