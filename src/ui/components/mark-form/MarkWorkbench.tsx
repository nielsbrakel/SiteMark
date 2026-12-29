import type { ReactNode } from 'react';
import type { ElementEffects, Hex, MarkBase, PageEffects } from '@/core/model/schema';
import { notImplemented } from '@/core/not-implemented';
import type { TargetKind } from './effect-catalog';

type EffectsOf<T extends TargetKind> = { page: PageEffects; element: ElementEffects }[T];

/** What one edit changes; the rest of the mark stays as it is. */
export type MarkChange<T extends TargetKind = TargetKind> = {
  readonly color?: Hex;
  readonly textColor?: MarkBase['textColor'];
  readonly effects?: EffectsOf<T>;
};

export type MarkWorkbenchProps<T extends TargetKind> = {
  readonly target: T;
  readonly color: Hex;
  readonly textColor: MarkBase['textColor'];
  readonly effects: EffectsOf<T>;
  /** The starting text of a newly turned-on effect. */
  readonly groupName: string;
  /** Saves a change; returns the refusal text, if any. */
  readonly onSave: (change: MarkChange<T>) => Promise<string | undefined>;
  /** The host's mock browser window, which stays in view. */
  readonly preview: ReactNode;
  /** The host's controls for what the mark marks, next to the color. */
  readonly children?: ReactNode;
};

export function MarkWorkbench<T extends TargetKind>(_props: MarkWorkbenchProps<T>): ReactNode {
  return notImplemented();
}
