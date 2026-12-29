import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hex, SiteGroup } from '@/core/model/schema';
import { anElementMark, aPageMark, aSiteGroup, aState } from '@/core/testing/builders';
import { axeViolations } from '../../../../tests/unit/axe';
import { atHash, optionsBackground } from '../../../../tests/unit/options-background';
import { byLabel, byRole, findRole } from '../../../../tests/unit/queries';
import { OptionsApp } from '../App';

const ribbon = aPageMark({ label: 'Prod ribbon' });
const outline = anElementMark({ target: { kind: 'element', selector: '#app' } });
const prod = aSiteGroup({ name: 'Production site', marks: [ribbon, outline] });

async function openAt(hash: string, group: SiteGroup = prod) {
  const background = optionsBackground(aState({ siteGroups: [group] }));
  atHash(hash);
  const view = render(<OptionsApp />);
  await screen.findByRole('main');
  return { background, container: view.container };
}

const groupHash = (group: SiteGroup = prod) => `#/groups/${group.id}`;
const markHash = (markId: string, group: SiteGroup = prod) => `${groupHash(group)}/marks/${markId}`;
const marks = () => byRole('region', { name: 'Marks' });
const cards = () => {
  const list = within(marks()).queryByRole('tablist', { name: 'Marks' });
  return list ? within(list).getAllByRole('tab') : [];
};
const cardTexts = () => cards().map((card) => card.textContent);
const card = (name: RegExp) => byRole('tab', { name }, marks());
/** The open mark's panel; the chosen effect's settings are a tab panel inside it. */
const editor = () => {
  const panel = marks().querySelector<HTMLElement>('[role="tabpanel"]');
  expect(panel, 'an open mark').not.toBeNull();
  return panel as HTMLElement;
};
const caption = () => editor().querySelector('[data-summary]')?.textContent ?? '';
const selectorField = () => byLabel('CSS selector', editor());
const addWholePage = () => screen.queryByRole('button', { name: 'Mark the whole page' });

function type(control: HTMLElement, value: string) {
  fireEvent.change(control, { target: { value } });
}

beforeEach(() => atHash(''));

describe('REQ-OPT-003 REQ-OPT-002 the marks are cards on the site group’s page (D-308)', () => {
  it('opens the first mark at once, without moving focus or the page', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    await openAt(groupHash());
    expect(cardTexts()).toEqual(['Prod ribbonRibbon', '#appOutline']);
    expect(card(/^Prod ribbon/)).toHaveAttribute('aria-selected', 'true');
    expect(byLabel('Ribbon text', editor())).toHaveValue('PROD');
    expect(document.body).toHaveFocus();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('brings the marks into view for a link to one mark, like the picker’s More options', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    await openAt(markHash(outline.id));
    expect(card(/^#app/)).toHaveAttribute('aria-selected', 'true');
    expect(scrollIntoView.mock.contexts).toEqual([marks()]);
  });

  it('opens the mark of the chosen card in place, with its own link', async () => {
    await openAt(groupHash());
    type(byLabel('URL pattern'), 'staging.example.com');
    fireEvent.click(card(/^#app/));
    await waitFor(() => expect(caption()).toBe('Element · #app · Outline'));
    expect(location.hash).toBe(markHash(outline.id));
    expect(byLabel('URL pattern')).toHaveValue('staging.example.com');
    expect(byRole('complementary', { name: 'Site groups' })).toBeInTheDocument();
  });

  it('opens the first mark for a link to a mark that no longer exists', async () => {
    await openAt(markHash('mrk-missing0'));
    expect(card(/^Prod ribbon/)).toHaveAttribute('aria-selected', 'true');
  });

  it('puts the mark for the whole page first, and the marks before the URL patterns', async () => {
    const group = aSiteGroup({ name: 'Other order', marks: [outline, aPageMark()] });
    await openAt(groupHash(group), group);
    expect(cardTexts()).toEqual(['Whole pageRibbon', '#appOutline']);
    const headings = within(byRole('main'))
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings.slice(0, 2)).toEqual(['Marks', 'URL patterns']);
  });

  it('has no axe violations', async () => {
    const { container } = await openAt(markHash(outline.id));
    editor();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('REQ-OPT-003 one mark for the whole page, and one per element (D-308)', () => {
  const elementsOnly = aSiteGroup({ name: 'Production site', marks: [outline] });
  const newSelector = () =>
    byLabel(
      'CSS selector',
      byRole('button', { name: 'Add element' }).closest('form') as HTMLElement,
    );
  const addElement = (selector: string) => {
    type(newSelector(), selector);
    fireEvent.submit(newSelector());
  };

  it('marks the whole page with a red ribbon, and opens that mark', async () => {
    const { background } = await openAt(groupHash(elementsOnly), elementsOnly);
    expect(addWholePage()).not.toBeNull();
    fireEvent.click(addWholePage() as HTMLElement);
    await waitFor(() => expect(cardTexts()).toEqual(['Whole pageRibbon', '#appOutline']));
    expect(background.commands).toEqual([
      {
        type: 'addMark',
        groupId: elementsOnly.id,
        mark: {
          enabled: true,
          color: '#c93a2e',
          textColor: 'auto',
          target: { kind: 'page' },
          effects: { ribbon: { text: 'Production site', corner: 'top-right' } },
        },
      },
    ]);
    await waitFor(() => expect(card(/^Whole page/)).toHaveAttribute('aria-selected', 'true'));
    expect(addWholePage()).toBeNull();
  });

  it('adds a mark on an element once it has a selector, and opens and focuses it', async () => {
    const { background } = await openAt(groupHash());
    newSelector().focus();
    addElement('#delete');
    await waitFor(() => expect(cardTexts().at(-1)).toBe('#deleteOutline'));
    expect(background.commands).toEqual([
      {
        type: 'addMark',
        groupId: prod.id,
        mark: {
          enabled: true,
          color: '#c93a2e',
          textColor: 'auto',
          target: { kind: 'element', selector: '#delete' },
          effects: { outline: { widthPx: 2, style: 'solid', pulse: false } },
        },
      },
    ]);
    await waitFor(() => expect(selectorField()).toHaveValue('#delete'));
    await waitFor(() => expect(card(/^#delete/)).toHaveFocus());
    expect(newSelector()).toHaveValue('');
  });

  it('keeps a selector that is typed but not added when another mark goes', async () => {
    await openAt(groupHash());
    type(newSelector(), '#half');
    fireEvent.click(byRole('button', { name: 'Remove mark' }, editor()));
    await waitFor(() => expect(cardTexts()).toEqual(['#appOutline']));
    expect(newSelector()).toHaveValue('#half');
  });

  it('refuses a new element without a valid selector, and says why', async () => {
    const { background } = await openAt(groupHash());
    addElement('div[');
    expect(newSelector()).toHaveAccessibleDescription(
      expect.stringContaining("This isn't a valid CSS selector."),
    );
    expect(newSelector()).toHaveFocus();
    expect(background.commands).toEqual([]);
  });

  it('keeps every page mark of older versions as a card of its own', async () => {
    const frame = aPageMark({ color: '#1f6feb' as Hex, effects: { frame: { widthPx: 6 } } });
    const older = aSiteGroup({ name: 'From 1.3.0', marks: [aPageMark(), outline, frame] });
    const { background } = await openAt(markHash(frame.id, older), older);
    expect(cardTexts()).toEqual(['Whole pageRibbon', 'Whole page 2Frame', '#appOutline']);
    expect(addWholePage()).toBeNull();
    expect(byRole('slider', { name: 'Frame width' }, editor())).toHaveValue('6');
    fireEvent.click(byRole('button', { name: 'Remove mark' }, editor()));
    await waitFor(() => expect(cardTexts()).toEqual(['Whole pageRibbon', '#appOutline']));
    expect(background.commands).toEqual([
      { type: 'removeMark', groupId: older.id, markId: frame.id },
    ]);
    expect(addWholePage()).toBeNull();
  });
});

describe('REQ-A11Y-002 REQ-OPT-003 focus stays with the marks after a Remove (WCAG 2.4.3)', () => {
  async function removeWithKeyboard() {
    const button = byRole('button', { name: 'Remove mark' }, editor());
    button.focus();
    fireEvent.click(button);
    await waitFor(() => expect(button.isConnected).toBe(false));
  }

  it('moves focus to the card of the mark that opens instead', async () => {
    await openAt(markHash(outline.id));
    await removeWithKeyboard();
    await waitFor(() => expect(card(/^Prod ribbon/)).toHaveFocus());
  });

  it('moves focus to the Marks heading when the last mark goes', async () => {
    const single = aSiteGroup({ name: 'Production site', marks: [ribbon] });
    await openAt(groupHash(single), single);
    await removeWithKeyboard();
    await waitFor(() => expect(byRole('heading', { name: 'Marks' })).toHaveFocus());
    expect(addWholePage()).not.toBeNull();
  });
});

describe('REQ-OPT-003 the mark editor: the element’s selector', () => {
  it('asks for a selector only for a mark on an element', async () => {
    await openAt(markHash(ribbon.id));
    expect(caption()).toBe('Prod ribbon · Whole page · Ribbon');
    expect(within(editor()).queryByLabelText('CSS selector')).toBeNull();
  });

  it('saves a new selector when the field loses focus', async () => {
    const { background } = await openAt(markHash(outline.id));
    expect(selectorField()).toHaveValue('#app');
    type(selectorField(), '#main .header');
    fireEvent.blur(selectorField());
    await waitFor(() => expect(caption()).toBe('Element · #main .header · Outline'));
    const { id: _id, ...draft } = outline;
    expect(background.commands).toEqual([
      {
        type: 'updateMark',
        groupId: prod.id,
        markId: outline.id,
        mark: { ...draft, target: { kind: 'element', selector: '#main .header' } },
      },
    ]);
  });

  it.each(['#main >', 'div[', ''])('refuses the selector %j with a reason', async (selector) => {
    const { background } = await openAt(markHash(outline.id));
    type(selectorField(), selector);
    fireEvent.blur(selectorField());
    expect(selectorField()).toHaveAccessibleDescription(
      expect.stringContaining("This isn't a valid CSS selector."),
    );
    expect(selectorField()).toHaveAttribute('aria-invalid', 'true');
    expect(background.commands).toEqual([]);
  });
});

describe('REQ-MARK-012 color presets, a custom hex color and the native picker', () => {
  const swatch = (name: string) =>
    byRole('radio', { name }, byRole('radiogroup', { name: 'Color' }, editor()));
  const customColor = () => byLabel('Custom color', editor());
  const openCustom = () => fireEvent.click(byRole('button', { name: 'More colors' }, editor()));
  const lastMark = (background: { commands: readonly unknown[] }) =>
    (background.commands.at(-1) as { mark?: { color?: string; textColor?: string } }).mark;

  it('offers the four presets and checks the mark’s color', async () => {
    await openAt(markHash(ribbon.id));
    expect(
      ['Red', 'Amber', 'Blue', 'Slate'].map((name) => swatch(name).getAttribute('aria-checked')),
    ).toEqual(['true', 'false', 'false', 'false']);
  });

  it('saves a preset when it is chosen', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    fireEvent.click(swatch('Blue'));
    await waitFor(() => expect(swatch('Blue')).toHaveAttribute('aria-checked', 'true'));
    expect(background.commands).toEqual([
      { type: 'updateMark', groupId: prod.id, markId: ribbon.id, mark: expect.any(Object) },
    ]);
    expect(lastMark(background)).toMatchObject({ color: '#1f6feb', target: ribbon.target });
  });

  it('saves a custom hex color, lowercased, when the field loses focus', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    openCustom();
    expect(customColor()).toHaveValue('#c93a2e');
    type(customColor(), '#ABCDEF');
    fireEvent.blur(customColor());
    await waitFor(() => expect(lastMark(background)?.color).toBe('#abcdef'));
    await waitFor(() => expect(swatch('Red')).toHaveAttribute('aria-checked', 'false'));
  });

  it('refuses a color that is not a hex value', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    openCustom();
    type(customColor(), 'red');
    fireEvent.blur(customColor());
    expect(customColor()).toHaveAccessibleDescription(
      expect.stringContaining('Enter a color like #1f6feb.'),
    );
    expect(background.commands).toEqual([]);
  });

  it('saves the color picked with the native picker', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    openCustom();
    type(byLabel('Pick a color', editor()), '#123456');
    await waitFor(() => expect(lastMark(background)?.color).toBe('#123456'));
  });
});

describe('REQ-MARK-011 text color: automatic black or white, or custom', () => {
  const textColor = (name: 'Auto' | 'Custom') =>
    byRole('radio', { name }, byRole('radiogroup', { name: 'Text color' }, editor()));
  const lastTextColor = (background: { commands: readonly unknown[] }) =>
    (background.commands.at(-1) as { mark?: { textColor?: string } }).mark?.textColor;

  it('is automatic by default and says which color that gives', async () => {
    await openAt(markHash(ribbon.id));
    expect(textColor('Auto')).toHaveAttribute('aria-checked', 'true');
    expect(editor()).toHaveTextContent('Automatic: white text on this color.');
  });

  it('switches to a custom text color, starting from the automatic one', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    fireEvent.click(textColor('Custom'));
    await waitFor(() => expect(lastTextColor(background)).toBe('#ffffff'));
    const field = await findRole('textbox', { name: 'Custom text color' }, editor());
    expect(field).toHaveValue('#ffffff');
    type(field, '#000000');
    fireEvent.blur(field);
    await waitFor(() => expect(lastTextColor(background)).toBe('#000000'));
  });

  it('goes back to automatic', async () => {
    const custom = aPageMark({ textColor: '#000000' as never });
    const group = aSiteGroup({ name: 'Custom', marks: [custom] });
    const { background } = await openAt(markHash(custom.id, group), group);
    expect(textColor('Custom')).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(textColor('Auto'));
    await waitFor(() => expect(lastTextColor(background)).toBe('auto'));
  });
});

describe('REQ-OPT-003 REQ-MARK-014 effect controls for the mark’s target', () => {
  const chip = (name: string) => byRole('tab', { name: new RegExp(`^${name}( On)?$`) }, editor());
  const settings = () => byRole('tabpanel', undefined, editor());
  const toggle = (name: string) => byRole('switch', { name }, settings());
  const chipNames = () =>
    within(byRole('tablist', { name: 'Effects' }, editor()))
      .getAllByRole('tab')
      .map((tab) => tab.textContent);
  const lastEffects = (background: { commands: readonly unknown[] }) =>
    (background.commands.at(-1) as { mark?: { effects?: unknown } }).mark?.effects;

  it('offers only the effects a page mark can have', async () => {
    await openAt(markHash(ribbon.id));
    expect(chipNames()).toEqual([
      'Ribbon On',
      'Banner',
      'Frame',
      'Tint',
      'Stripes',
      'Watermark',
      'Title prefix',
      'Favicon',
    ]);
  });

  it('offers only the effects an element mark can have', async () => {
    await openAt(markHash(outline.id));
    expect(chipNames()).toEqual(['Ribbon', 'Outline On', 'Tint', 'Stripes']);
  });

  it('shows which effects are on and keeps the last one on', async () => {
    await openAt(markHash(ribbon.id));
    expect(toggle('Ribbon')).toBeChecked();
    expect(toggle('Ribbon')).toBeDisabled();
    fireEvent.click(chip('Frame'));
    expect(toggle('Frame')).not.toBeChecked();
  });

  it('says why the last effect can’t be turned off (WCAG 1.3.1)', async () => {
    await openAt(markHash(ribbon.id));
    expect(toggle('Ribbon')).toHaveAccessibleDescription('A mark needs at least one effect.');
    fireEvent.click(chip('Frame'));
    expect(toggle('Frame')).not.toHaveAccessibleDescription();
  });

  it('turns an effect on with its defaults and shows its settings', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    fireEvent.click(chip('Frame'));
    fireEvent.click(toggle('Frame'));
    await waitFor(() => expect(toggle('Frame')).toBeChecked());
    expect(lastEffects(background)).toEqual({ ...ribbon.effects, frame: { widthPx: 4 } });
    const width = byRole('slider', { name: 'Frame width' }, settings());
    expect(width).toHaveAttribute('min', '2');
    expect(width).toHaveAttribute('max', '16');
    fireEvent.click(chip('Ribbon'));
    expect(toggle('Ribbon')).toBeEnabled();
  });

  it('turns an effect off', async () => {
    const both = aPageMark({
      effects: { ribbon: { text: 'PROD', corner: 'top-left' }, frame: { widthPx: 6 } },
    });
    const group = aSiteGroup({ name: 'Both', marks: [both] });
    const { background } = await openAt(markHash(both.id, group), group);
    fireEvent.click(chip('Frame'));
    fireEvent.click(toggle('Frame'));
    await waitFor(() => expect(toggle('Frame')).not.toBeChecked());
    expect(lastEffects(background)).toEqual({ ribbon: { text: 'PROD', corner: 'top-left' } });
  });

  it('uses the tint range of the target: 3–15 % on a page, 5–40 % on an element', async () => {
    const tinted = aPageMark({ effects: { tint: { opacityPct: 10 } } });
    const tintedElement = anElementMark({ effects: { tint: { opacityPct: 30 } } });
    const group = aSiteGroup({ name: 'Tints', marks: [tinted, tintedElement] });
    const { background } = await openAt(markHash(tinted.id, group), group);
    const slider = () => byRole('slider', { name: 'Tint opacity' }, settings());
    expect([slider().getAttribute('min'), slider().getAttribute('max')]).toEqual(['3', '15']);
    fireEvent.change(slider(), { target: { value: '12' } });
    await waitFor(() => expect(lastEffects(background)).toEqual({ tint: { opacityPct: 12 } }));
    act(() => atHash(markHash(tintedElement.id, group)));
    act(() => window.dispatchEvent(new HashChangeEvent('hashchange')));
    await waitFor(() => expect(slider()).toHaveAttribute('max', '40'));
    expect(slider()).toHaveAttribute('min', '5');
  });

  it('saves a ribbon corner', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    const corners = byRole('radiogroup', { name: 'Ribbon corner' }, settings());
    fireEvent.click(byRole('radio', { name: 'Bottom left' }, corners));
    await waitFor(() =>
      expect(lastEffects(background)).toEqual({ ribbon: { text: 'PROD', corner: 'bottom-left' } }),
    );
  });
});

describe('REQ-MARK-015 ribbon and banner text is required', () => {
  const ribbonText = () => byLabel('Ribbon text', editor());

  it('saves a new ribbon text on blur, at most 16 characters', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    expect(ribbonText()).toHaveValue('PROD');
    expect(ribbonText()).toHaveAttribute('maxlength', '16');
    type(ribbonText(), 'LIVE');
    fireEvent.blur(ribbonText());
    await waitFor(() =>
      expect(background.commands.at(-1)).toMatchObject({
        mark: { effects: { ribbon: { text: 'LIVE', corner: 'top-right' } } },
      }),
    );
  });

  it('refuses an empty text, so a mark never relies on color alone', async () => {
    const { background } = await openAt(markHash(ribbon.id));
    type(ribbonText(), '   ');
    fireEvent.blur(ribbonText());
    expect(ribbonText()).toHaveAccessibleDescription(
      expect.stringContaining("Enter a text, so the mark doesn't rely on color alone."),
    );
    expect(background.commands).toEqual([]);
  });
});
