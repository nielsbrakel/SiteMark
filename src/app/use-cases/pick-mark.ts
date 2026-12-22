import { EFFECT_TEXT_MAX } from '../../core/limits';
import type { ElementEffects, ElementMark, MarkDraft } from '../../core/model/schema';
import { assertNever } from '../../core/result';
import type { ElementEffectKind, SavePick } from '../protocol';

// What a pick turns into (REQ-PICK-005): the panel only chooses effect chips and a color, so each
// chip gets default settings here; the options page tunes them later ("More options…").

function effectFor(kind: ElementEffectKind, hostname: string): ElementEffects {
  switch (kind) {
    case 'ribbon':
      return { ribbon: { text: hostname.slice(0, EFFECT_TEXT_MAX.ribbon), corner: 'top-right' } };
    case 'outline':
      return { outline: { widthPx: 3, style: 'solid', pulse: false } };
    case 'tint':
      return { tint: { opacityPct: 20 } };
    case 'stripes':
      return { stripes: { opacityPct: 20 } };
    default:
      return assertNever(kind);
  }
}

/** The element mark a pick describes; a ribbon shows the host, like "Mark this site". */
export function pickedMark(pick: SavePick, hostname: string): MarkDraft {
  const effects: ElementEffects = {};
  for (const kind of pick.effects) Object.assign(effects, effectFor(kind, hostname));
  return {
    enabled: true,
    color: pick.color,
    textColor: 'auto',
    target: { kind: 'element', selector: pick.selector },
    effects,
  };
}

/** The same mark on a new element: a re-pick keeps everything else (REQ-PICK-007). */
export function repickedMark({ id: _, ...mark }: ElementMark, selector: string): MarkDraft {
  return { ...mark, target: { kind: 'element', selector } };
}
