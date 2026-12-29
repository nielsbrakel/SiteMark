import type { ReactNode } from 'react';
import type { ElementEffects, Hex, PageEffects } from '@/core/model/schema';
import { notImplemented } from '@/core/not-implemented';
import type { TargetKind } from './effect-catalog';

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
  /** The id of the heading that names the cards. */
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

/** The marks as picture cards, a tab list whose one panel is the open mark's editor (D-308). */
export function MarkCards(_props: MarkCardsProps): ReactNode {
  return notImplemented();
}
