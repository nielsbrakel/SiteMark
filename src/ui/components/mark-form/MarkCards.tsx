import { type ReactNode, useEffect, useRef } from 'react';
import type { ElementEffects, Hex, PageEffects } from '@/core/model/schema';
import { isFocusLost } from '../focus-lost';
import { useTabs } from '../roving';
import { EFFECT_NAMES, effectsOn, type TargetKind } from './effect-catalog';
import styles from './MarkCards.module.css';
import { MarkPicture } from './MarkPicture';
import { useT } from './translate';

/** What a card shows of a mark. */
export type MarkCard = {
  readonly id: string;
  /** What the mark marks, or its label; user text brings its own `translate="no"`. */
  readonly name: ReactNode;
  readonly target: TargetKind;
  readonly color: Hex;
  readonly effects: PageEffects | ElementEffects;
};

export type MarkCardsProps = {
  /** The id of the heading that names the cards; it takes focus when the last mark goes (tabIndex -1). */
  readonly labelledBy: string;
  readonly cards: readonly MarkCard[];
  /** The mark that is open in the panel. */
  readonly selectedId: string | undefined;
  readonly onSelect: (id: string) => void;
  /** The buttons that add a mark, after the last card. */
  readonly actions: ReactNode;
  /** The open mark's editor. */
  readonly children: ReactNode;
};

/** The one effect that is on, or how many: enough to tell the cards apart. */
function EffectHint({ effects }: Pick<MarkCard, 'effects'>): ReactNode {
  const t = useT();
  const [first, ...more] = effectsOn(effects);
  if (more.length > 0) return t('optionsEffectCount', String(more.length + 1));
  return first && t(EFFECT_NAMES[first]);
}

/**
 * Adding or removing a mark takes away the control that did it: focus then goes to the card that
 * opened, or to the heading when no mark is left (WCAG 2.4.3). Never on the first render.
 */
function useOpenedCardFocus(selectedId: string | undefined, headingId: string) {
  const rowRef = useRef<HTMLDivElement>(null);
  const shown = useRef(selectedId);
  useEffect(() => {
    if (shown.current === selectedId) return;
    shown.current = selectedId;
    if (!isFocusLost()) return;
    const card = rowRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    (card ?? document.getElementById(headingId))?.focus();
  }, [selectedId, headingId]);
  return rowRef;
}

/** Cards can push the editor out of sight (a phone, many marks): choosing one then scrolls to it. */
function showPanel(panel: HTMLElement | null): void {
  if (panel && panel.getBoundingClientRect().top > innerHeight * 0.66) panel.scrollIntoView();
}

/**
 * A site group's marks as picture cards (D-308), shared by the options page and the playground: a tab
 * list whose one panel is the open mark's editor, so choosing a card swaps the editor in place.
 */
export function MarkCards({
  labelledBy,
  cards,
  selectedId,
  onSelect,
  actions,
  children,
}: MarkCardsProps): ReactNode {
  const selected = cards.findIndex((card) => card.id === selectedId);
  const tabs = useTabs(cards.length, selected, (index) => {
    const card = cards[index];
    if (card) onSelect(card.id);
  });
  const panelRef = useRef<HTMLDivElement>(null);
  const rowRef = useOpenedCardFocus(selectedId, labelledBy);
  return (
    <>
      <div ref={rowRef} className={styles.row}>
        {cards.length > 0 && (
          <div role="tablist" aria-labelledby={labelledBy} className={styles.cards}>
            {cards.map((card, index) => (
              <button
                key={card.id}
                {...tabs.tab(index)}
                onClick={() => {
                  onSelect(card.id);
                  showPanel(panelRef.current);
                }}
                className={`${styles.card} sm-pick`}
              >
                <MarkPicture color={card.color} target={card.target} effects={card.effects} />
                <span className={styles.text}>
                  <span className={styles.name}>{card.name}</span>
                  <span className={styles.hint}>
                    <EffectHint effects={card.effects} />
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        {actions}
      </div>
      {selected >= 0 && (
        <div ref={panelRef} {...tabs.panel} className={styles.panel}>
          {children}
        </div>
      )}
    </>
  );
}
