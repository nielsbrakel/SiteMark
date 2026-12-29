import type { ReactNode } from 'react';
import type { ElementEffects, Hex, PageEffects } from '@/core/model/schema';
import { paintColor } from '../paint';
import { type EffectName, effectsOn, type TargetKind } from './effect-catalog';
import styles from './MarkPicture.module.css';

export type MarkPictureProps = {
  readonly color: Hex;
  readonly target: TargetKind;
  readonly effects: PageEffects | ElementEffects;
};

/**
 * A thumbnail of a mark: a tiny page with the effects drawn on it, or on its button, in the mark's
 * color. A sketch to recognize a mark by; the live preview is the real thing. Decorative.
 */
export function MarkPicture({ color, target, effects }: MarkPictureProps): ReactNode {
  const places: Partial<Record<EffectName, string | undefined>> = {
    ribbon: effects.ribbon?.corner,
    banner: 'banner' in effects ? effects.banner?.edge : undefined,
  };
  const drawn = effectsOn(effects).map((effect) => (
    <span key={effect} data-effect={effect} data-at={places[effect]} />
  ));
  return (
    <span
      ref={(element) => paintColor(element, '--sm-chip-color', color)}
      aria-hidden="true"
      className={styles.picture}
    >
      <span className={styles.line} />
      <span className={styles.line} />
      <span className={styles.button}>{target === 'element' && drawn}</span>
      {target === 'page' && drawn}
    </span>
  );
}
