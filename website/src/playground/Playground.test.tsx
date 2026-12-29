import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { axeViolations } from '../../../tests/unit/axe';
import { byLabel, byRole } from '../../../tests/unit/queries';
import { pagesForDom, showPage } from '../../tests/unit/page-dom';
import type { RenderedPage } from '../entry-server';
import { createWebsiteTranslator, loadCatalogs, type WebsiteTranslator } from '../i18n/website-t';
import { Playground } from './Playground';

let en: WebsiteTranslator;
let pages: RenderedPage[];

beforeAll(async () => {
  en = createWebsiteTranslator('en', await loadCatalogs('en'));
  pages = await pagesForDom();
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

const chips = () =>
  within(byRole('tablist', { name: 'Effects' }))
    .getAllByRole('tab')
    .map((tab) => tab.textContent?.replace(' On', ''));
const choose = (effect: string) =>
  fireEvent.click(byRole('tab', { name: new RegExp(`^${effect}( On)?$`) }));
const flip = (name: string) => fireEvent.click(byRole('switch', { name }));
const target = (name: 'Page' | 'Element') =>
  byRole('radio', { name }, byRole('radiogroup', { name: 'Target' }));
const BUTTON_SWITCH = 'Also mark the Delete customer button';
const status = () => screen.getByText(/^The page shows/).textContent;

describe('REQ-PLAY-001 the playground is the options page’s mark editor around a mock browser', () => {
  it('offers the same colors, text color and page effects as the mark editor', () => {
    render(<Playground t={en.t} />);
    const swatches = within(screen.getByRole('radiogroup', { name: 'Color' }));
    expect(swatches.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual(
      ['Red', 'Amber', 'Blue', 'Slate'],
    );
    expect(screen.getByRole('radio', { name: 'Red' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radiogroup', { name: 'Text color' })).toBeInTheDocument();
    expect(chips()).toEqual([
      'Ribbon',
      'Banner',
      'Frame',
      'Tint',
      'Stripes',
      'Watermark',
      'Title prefix',
      'Favicon',
    ]);
  });

  it('starts with the ribbon, which stays on as the last effect, and shows one effect’s settings', () => {
    render(<Playground t={en.t} />);
    expect(byRole('tabpanel')).toHaveAccessibleName('Ribbon On');
    expect(byRole('switch', { name: 'Ribbon' })).toBeDisabled();
    expect(byLabel('Ribbon text')).toHaveValue('PROD');
    choose('Frame');
    expect(screen.queryByRole('slider', { name: 'Frame width' })).toBeNull();
    flip('Frame');
    expect(byRole('slider', { name: 'Frame width' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Ribbon text')).toBeNull();
    choose('Ribbon');
    expect(byRole('switch', { name: 'Ribbon' })).toBeEnabled();
  });

  it('leaves the sample button unmarked until asked, then edits its mark', () => {
    render(<Playground t={en.t} />);
    expect(screen.queryByRole('radiogroup', { name: 'Target' })).toBeNull();
    flip(BUTTON_SWITCH);
    expect(target('Element')).toHaveAttribute('aria-checked', 'true');
    expect(chips()).toEqual(['Ribbon', 'Outline', 'Tint', 'Stripes']);
    expect(byRole('slider', { name: 'Outline width' })).toBeInTheDocument();
  });

  it('switches between the page mark and the button mark, and keeps both', () => {
    render(<Playground t={en.t} />);
    flip(BUTTON_SWITCH);
    choose('Tint');
    flip('Tint');
    fireEvent.click(target('Page'));
    expect(chips()).toContain('Watermark');
    expect(byLabel('Ribbon text')).toHaveValue('PROD');
    expect(status()).toBe(
      'The page shows ribbon in red. The Delete customer button has outline, tint.',
    );
    fireEvent.click(target('Element'));
    expect(byRole('slider', { name: 'Outline width' })).toBeInTheDocument();
  });

  it('goes back to the page mark when the button’s mark is turned off', () => {
    render(<Playground t={en.t} />);
    flip(BUTTON_SWITCH);
    expect(chips()).toContain('Outline');
    flip(BUTTON_SWITCH);
    expect(screen.queryByRole('radiogroup', { name: 'Target' })).toBeNull();
    expect(chips()).toContain('Watermark');
    expect(status()).toBe('The page shows ribbon in red.');
  });

  it('has a SiteMark switch that turns every mark off and on, like the extension does for a page', () => {
    render(<Playground t={en.t} />);
    const toggle = screen.queryByRole('switch', { name: 'SiteMark on this page' });
    expect(toggle?.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle as HTMLElement);
    expect(toggle?.getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByText('SiteMark is off, so the page shows no marks.')).not.toBeNull();
    fireEvent.click(toggle as HTMLElement);
    expect(status()).toBe('The page shows ribbon in red.');
  });

  it('shows a mock browser: tab title, sample address and a sample web shop', () => {
    render(<Playground t={en.t} />);
    const preview = screen.getByRole('figure', { name: 'Preview of a marked page' });
    expect(preview.textContent).toContain('Leaf & Lamp');
    expect(preview.textContent).toContain('https://shop.example.com/');
  });

  it('has its own page at /playground/ and /nl/playground/, with the playground as an island', () => {
    for (const [file, heading] of [
      ['playground/index.html', 'Playground'],
      ['nl/playground/index.html', 'Uitproberen'],
    ] as const) {
      showPage(pages, file);
      expect(screen.queryByRole('heading', { level: 1 })?.textContent).toBe(heading);
      const island = document.querySelector<HTMLElement>('[data-island="playground"]');
      expect(island?.querySelector('figure')).not.toBeNull();
    }
  });
});

describe('REQ-PLAY-006 input shows the options page’s checks and messages', () => {
  it('refuses a custom color that is not a hex color', async () => {
    render(<Playground t={en.t} />);
    fireEvent.click(byRole('button', { name: 'More colors' }));
    const field = byLabel('Custom color');
    fireEvent.change(field, { target: { value: 'blue' } });
    fireEvent.blur(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter a color like #1f6feb.')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: '#00ff88' } });
    fireEvent.blur(field);
    await waitFor(() => expect(field.getAttribute('aria-invalid')).toBeNull());
  });

  it('refuses an empty ribbon text', () => {
    render(<Playground t={en.t} />);
    const field = screen.getByRole('textbox', { name: 'Ribbon text' });
    fireEvent.change(field, { target: { value: '   ' } });
    fireEvent.blur(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(
      screen.getByText("Enter a text, so the mark doesn't rely on color alone."),
    ).toBeInTheDocument();
  });
});

describe('REQ-PLAY-005 the playground is accessible', () => {
  it('has no axe violations with every effect on and a field showing an error', async () => {
    const { container } = render(<Playground t={en.t} />);
    for (const name of ['Banner', 'Frame', 'Tint', 'Stripes', 'Watermark', 'Title prefix']) {
      choose(name);
      flip(name);
      expect(await axeViolations(container), name).toEqual([]);
    }
    flip(BUTTON_SWITCH);
    fireEvent.click(byRole('button', { name: 'More colors' }));
    const hex = byLabel('Custom color');
    fireEvent.change(hex, { target: { value: 'nope' } });
    fireEvent.blur(hex);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('tells assistive technology what the preview shows, in words', () => {
    render(<Playground t={en.t} />);
    expect(status()).toBe('The page shows ribbon in red.');
    fireEvent.click(screen.getByRole('radio', { name: 'Slate' }));
    choose('Frame');
    flip('Frame');
    expect(status()).toBe('The page shows ribbon, frame in slate.');
    flip(BUTTON_SWITCH);
    expect(status()).toBe(
      'The page shows ribbon, frame in slate. The Delete customer button has outline.',
    );
  });
});
