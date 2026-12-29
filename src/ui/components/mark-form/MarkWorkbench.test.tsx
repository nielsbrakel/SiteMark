import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ElementEffects, Hex, PageEffects } from '@/core/model/schema';
import { axeViolations } from '../../../../tests/unit/axe';
import { byLabel, byRole } from '../../../../tests/unit/queries';
import { type MarkChange, MarkWorkbench } from './MarkWorkbench';
import { TranslateContext } from './translate';

// The Workbench (D-307) on its own; the options page and the playground test it with their data.
// The key is the label: tests read the controls by the key they are translated from.

type Values = {
  readonly color?: Hex;
  readonly target?: 'page' | 'element';
  readonly effects: PageEffects | ElementEffects;
};

const RIBBON: PageEffects = { ribbon: { text: 'PROD', corner: 'top-right' } };
const RED = '#c93a2e' as Hex;

/** A host that keeps every change, like the options page and the playground do. */
function Host(props: Values & { readonly spy: Spy; readonly onRemove?: () => void }) {
  const { color = RED, target = 'page', effects, spy, onRemove } = props;
  const [mark, setMark] = useState({ color, textColor: 'auto' as Hex | 'auto', effects });
  return (
    <TranslateContext
      value={(key, substitution) => (substitution ? `${key} ${substitution}` : key)}
    >
      <MarkWorkbench
        {...mark}
        target={target}
        groupName="Production"
        onSave={async (change: MarkChange) => {
          spy(change);
          setMark((current) => ({ ...current, ...change }));
          return undefined;
        }}
        preview={<p>preview</p>}
        caption="what it marks"
        {...(onRemove && { onRemove })}
      >
        <p>host controls</p>
      </MarkWorkbench>
    </TranslateContext>
  );
}

type Spy = (change: MarkChange) => void;

function open(values: Values) {
  const spy = vi.fn<Spy>();
  const view = render(<Host {...values} spy={spy} />);
  const switchTo = (target: 'page' | 'element', effects: Values['effects']) =>
    view.rerender(<Host key={target} target={target} effects={effects} spy={spy} />);
  return { spy, switchTo, container: view.container };
}

const chips = () => within(byRole('tablist', { name: 'optionsEffects' })).queryAllByRole('tab');
const chip = (name: string) => byRole('tab', { name: new RegExp(`^${name}( optionsGroupOn)?$`) });
const chosen = () =>
  chips()
    .filter((tab) => tab.getAttribute('aria-selected') === 'true')
    .map((tab) => tab.textContent);
const panel = () => byRole('tabpanel');
const toggle = (name: string) => byRole('switch', { name }, panel());

describe('REQ-OPT-003 the Workbench shows one effect at a time (D-307)', () => {
  it('has a chip for every effect the target can have', () => {
    open({ effects: RIBBON });
    expect(chips().map((tab) => tab.textContent?.replace(' optionsGroupOn', ''))).toEqual([
      'effectRibbon',
      'effectBanner',
      'effectFrame',
      'effectTint',
      'effectStripes',
      'effectWatermark',
      'effectTitlePrefix',
      'effectFavicon',
    ]);
  });

  it('has only the element effects for an element mark', () => {
    open({ target: 'element', effects: { outline: { widthPx: 2, style: 'solid', pulse: false } } });
    expect(chips().map((tab) => tab.textContent?.replace(' optionsGroupOn', ''))).toEqual([
      'effectRibbon',
      'effectOutline',
      'effectTint',
      'effectStripes',
    ]);
    expect(chosen()).toEqual(['effectOutline optionsGroupOn']);
  });

  it('starts at the first effect that is on, and says in words which ones are on', () => {
    open({ effects: { frame: { widthPx: 4 }, tint: { opacityPct: 8 } } });
    expect(chosen()).toEqual(['effectFrame optionsGroupOn']);
    expect(chip('effectTint')).toHaveAccessibleName('effectTint optionsGroupOn');
    expect(chip('effectBanner')).toHaveAccessibleName('effectBanner');
  });

  it('shows only the chosen effect’s switch and settings', () => {
    const { spy } = open({ effects: { ...RIBBON, frame: { widthPx: 4 } } });
    expect(byLabel('optionsRibbonText', panel())).toHaveValue('PROD');
    expect(screen.queryByRole('slider', { name: 'optionsFrameWidth' })).toBeNull();
    fireEvent.click(chip('effectFrame'));
    expect(byRole('slider', { name: 'optionsFrameWidth' }, panel())).toBeInTheDocument();
    expect(screen.queryByLabelText('optionsRibbonText')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it('turns the chosen effect on with its defaults and off again', () => {
    const { spy } = open({ effects: RIBBON });
    fireEvent.click(chip('effectBanner'));
    expect(toggle('effectBanner')).not.toBeChecked();
    expect(screen.queryByLabelText('optionsBannerText')).toBeNull();
    fireEvent.click(toggle('effectBanner'));
    const banner = { text: 'Production', edge: 'top', size: 'compact' };
    expect(spy).toHaveBeenLastCalledWith({ effects: { ...RIBBON, banner } });
    expect(byLabel('optionsBannerText', panel())).toHaveValue('Production');
    fireEvent.click(toggle('effectBanner'));
    expect(spy).toHaveBeenLastCalledWith({ effects: RIBBON });
    expect(chosen()).toEqual(['effectBanner']);
  });

  it('keeps the last effect on and says why', () => {
    open({ effects: RIBBON });
    expect(toggle('effectRibbon')).toBeDisabled();
    expect(toggle('effectRibbon')).toHaveAccessibleDescription('optionsLastEffectHint');
    fireEvent.click(chip('effectFrame'));
    fireEvent.click(toggle('effectFrame'));
    fireEvent.click(chip('effectRibbon'));
    expect(toggle('effectRibbon')).toBeEnabled();
  });

  it('saves a slider moved just before another chip is chosen', () => {
    const { spy } = open({ effects: { frame: { widthPx: 4 }, tint: { opacityPct: 8 } } });
    const width = byRole('slider', { name: 'optionsFrameWidth' }, panel());
    act(() => fireEvent.change(width, { target: { value: '9' } }));
    act(() => fireEvent.click(chip('effectTint')));
    expect(spy.mock.calls).toEqual([
      [{ effects: { frame: { widthPx: 9 }, tint: { opacityPct: 8 } } }],
    ]);
  });
});

describe('REQ-OPT-003 the preview says what the mark is, and can take it away (D-308)', () => {
  it('shows the caption under the preview', () => {
    const { container } = open({ effects: RIBBON });
    expect(container.textContent).toMatch(/^preview\s*what it marks/);
  });

  it('has a Remove button only for a mark that can go', () => {
    const onRemove = vi.fn();
    const spy = vi.fn<Spy>();
    const { rerender } = render(<Host effects={RIBBON} spy={spy} />);
    expect(screen.queryByRole('button', { name: 'optionsRemove' })).toBeNull();
    rerender(<Host effects={RIBBON} spy={spy} onRemove={onRemove} />);
    fireEvent.click(byRole('button', { name: 'optionsRemove' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe('REQ-MARK-011 the text color sits with the effects that show text in a color', () => {
  const textColor = () => screen.queryByRole('radiogroup', { name: 'optionsTextColor' });

  it('shows with a ribbon or banner that is on, and nowhere else', () => {
    open({ effects: { ...RIBBON, frame: { widthPx: 4 } } });
    expect(panel()).toContainElement(textColor());
    fireEvent.click(chip('effectFrame'));
    expect(textColor()).toBeNull();
    fireEvent.click(chip('effectBanner'));
    expect(textColor()).toBeNull();
    fireEvent.click(toggle('effectBanner'));
    expect(panel()).toContainElement(textColor());
  });

  it('saves the text color on its own', () => {
    const { spy } = open({ effects: RIBBON });
    fireEvent.click(byRole('radio', { name: 'optionsTextCustom' }, panel()));
    expect(spy).toHaveBeenLastCalledWith({ textColor: '#ffffff' });
  });
});

describe('REQ-MARK-012 a custom color opens from the + next to the presets', () => {
  const more = () => byRole('button', { name: 'optionsMoreColors' });

  it('is closed for a preset color and opens on demand', () => {
    open({ effects: RIBBON });
    expect(more()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('optionsCustomColor')).toBeNull();
    fireEvent.click(more());
    expect(more()).toHaveAttribute('aria-expanded', 'true');
    expect(byLabel('optionsCustomColor')).toHaveValue(RED);
    expect(byLabel('optionsPickColor')).toBeInTheDocument();
  });

  it('starts open for a color that is not a preset', () => {
    open({ color: '#123456' as Hex, effects: RIBBON });
    expect(more()).toHaveAttribute('aria-expanded', 'true');
    expect(byLabel('optionsCustomColor')).toHaveValue('#123456');
  });
});

describe('REQ-A11Y-003 REQ-A11Y-002 the chips are tabs with roving focus', () => {
  it('moves and chooses with the arrow keys, Home and End', () => {
    open({ effects: RIBBON });
    const press = (key: string) =>
      fireEvent.keyDown(document.activeElement ?? document.body, { key });
    act(() => chip('effectRibbon').focus());
    press('ArrowRight');
    expect(chip('effectBanner')).toHaveFocus();
    expect(toggle('effectBanner')).toBeInTheDocument();
    press('End');
    expect(chip('effectFavicon')).toHaveFocus();
    press('ArrowRight');
    expect(chip('effectRibbon')).toHaveFocus();
    press('ArrowLeft');
    expect(chip('effectFavicon')).toHaveFocus();
    press('Home');
    expect(chosen()).toEqual(['effectRibbon optionsGroupOn']);
  });

  it('puts only the chosen chip in the tab order and names the panel after it', () => {
    open({ effects: RIBBON });
    fireEvent.click(chip('effectTint'));
    expect(chips().filter((tab) => tab.tabIndex === 0)).toEqual([chip('effectTint')]);
    expect(chip('effectTint')).toHaveAttribute('aria-controls', panel().id);
    expect(panel()).toHaveAccessibleName('effectTint');
  });

  it('puts the preview and the host’s controls before the effects', () => {
    const { container } = open({ effects: RIBBON });
    const order = ['preview', 'optionsColor', 'host controls', 'effectRibbon'];
    const at = order.map((text) => container.textContent?.indexOf(text) ?? -1);
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('has no axe violations with the effect on, off, and the custom color open', async () => {
    const { container } = open({ effects: RIBBON });
    fireEvent.click(byRole('button', { name: 'optionsMoreColors' }));
    expect(await axeViolations(container)).toEqual([]);
    fireEvent.click(chip('effectStripes'));
    expect(await axeViolations(container)).toEqual([]);
  });
});
