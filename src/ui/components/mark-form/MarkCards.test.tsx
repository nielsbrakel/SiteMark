import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import type { Hex } from '@/core/model/schema';
import { axeViolations } from '../../../../tests/unit/axe';
import { byRole } from '../../../../tests/unit/queries';
import { type MarkCard, MarkCards } from './MarkCards';
import { TranslateContext } from './translate';

// The key is the label: tests read the texts by the key they are translated from.

const PAGE: MarkCard = {
  id: 'page',
  name: 'Whole page',
  target: 'page',
  color: '#c93a2e' as Hex,
  effects: {
    frame: { widthPx: 4 },
    ribbon: { text: 'PROD', corner: 'bottom-left' },
    banner: { text: 'Production', edge: 'bottom', size: 'compact' },
  },
};
const BUTTON: MarkCard = {
  id: 'button',
  name: <span translate="no">#delete</span>,
  target: 'element',
  color: '#1f6feb' as Hex,
  effects: { outline: { widthPx: 2, style: 'solid', pulse: false } },
};

function Host({ cards }: { readonly cards: readonly MarkCard[] }) {
  const [selected, setSelected] = useState(cards[0]?.id);
  return (
    <TranslateContext value={(key, count) => (count ? `${key} ${count}` : key)}>
      <h3 id="marks">Marks</h3>
      <MarkCards
        labelledBy="marks"
        cards={cards}
        selectedId={selected}
        onSelect={setSelected}
        actions={<button type="button">Add</button>}
      >
        <p>editor of {selected}</p>
      </MarkCards>
    </TranslateContext>
  );
}

const open = (cards = [PAGE, BUTTON]) => render(<Host cards={cards} />).container;
const cardsOf = () => within(byRole('tablist', { name: 'Marks' })).getAllByRole('tab');
const card = (name: RegExp) => byRole('tab', { name });
const picture = (name: RegExp) =>
  card(name).querySelector<HTMLElement>('[aria-hidden="true"]') as HTMLElement;

describe('REQ-OPT-003 a card per mark, with one mark open under them (D-308)', () => {
  it('names each mark and says what is on: the one effect, or how many', () => {
    open();
    expect(cardsOf().map((tab) => tab.textContent)).toEqual([
      'Whole pageoptionsEffectCount 3',
      '#deleteeffectOutline',
    ]);
  });

  it('opens the mark of the chosen card in the panel, which it names', () => {
    open();
    expect(byRole('tabpanel', { name: /^Whole page/ })).toHaveTextContent('editor of page');
    fireEvent.click(card(/^#delete/));
    expect(byRole('tabpanel', { name: /^#delete/ })).toHaveTextContent('editor of button');
    expect(card(/^#delete/)).toHaveAttribute('aria-selected', 'true');
  });

  it('draws the effects in the mark’s color, for sighted users only', () => {
    open();
    const drawn = [...picture(/^Whole page/).querySelectorAll<HTMLElement>('[data-effect]')];
    expect(drawn.map(({ dataset }) => [dataset.effect, dataset.at])).toEqual([
      ['ribbon', 'bottom-left'],
      ['banner', 'bottom'],
      ['frame', undefined],
    ]);
    const color = (name: RegExp) => picture(name).style.getPropertyValue('--sm-chip-color');
    expect([color(/^Whole page/), color(/^#delete/)]).toEqual([PAGE.color, BUTTON.color]);
  });

  it('keeps the add buttons outside the list of marks, and has no panel without a mark', () => {
    open([]);
    expect(byRole('button', { name: 'Add' }).closest('[role="tablist"]')).toBeNull();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('tabpanel')).toBeNull();
  });
});

describe('REQ-A11Y-003 REQ-A11Y-002 the cards work from the keyboard', () => {
  it('opens the next card with an arrow key and keeps one card in the tab order', () => {
    open();
    act(() => card(/^Whole page/).focus());
    fireEvent.keyDown(card(/^Whole page/), { key: 'ArrowRight' });
    expect(card(/^#delete/)).toHaveFocus();
    expect(byRole('tabpanel')).toHaveTextContent('editor of button');
    expect(cardsOf().map((tab) => tab.tabIndex)).toEqual([-1, 0]);
  });

  it('has no axe violations', async () => {
    expect(await axeViolations(open())).toEqual([]);
  });
});
