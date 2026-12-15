import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Hero from '../hero';

vi.mock('animejs', () => ({
  animate: vi.fn(() => ({ pause: vi.fn() })),
  stagger: vi.fn(() => 0),
  split: vi.fn(() => ({ words: [], revert: vi.fn() })),
}));

describe('Hero', () => {
  it('renders the headline and a CTA link to /login', () => {
    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /agendar demonstração|come(c|ç)ar agora/i })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('renders a link to open the mobile app in a new tab', () => {
    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    );
    const mobileLink = screen.getByRole('link', { name: /abrir app mobile/i });
    expect(mobileLink).toHaveAttribute('href', 'http://localhost:8081');
    expect(mobileLink).toHaveAttribute('target', '_blank');
    expect(mobileLink).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('renders three floating decorative icons', () => {
    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    );
    expect(screen.getAllByTestId('hero-floating-icon')).toHaveLength(3);
  });
});
