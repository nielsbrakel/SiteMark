import type { ReactNode } from 'react';
import type { Mark } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { EFFECT_NAMES, effectsOn } from '@/ui/components/mark-form/effect-catalog';

const SEPARATOR = ' · ';

/** User text (a label, a selector), out of reach of page translators (REQ-I18N-003). */
function UserText({ text }: { readonly text: string }): ReactNode {
  return <span translate="no">{text}</span>;
}

/**
 * A mark's name on its card (D-308): its label, else what it marks. `nth` tells apart the page marks
 * of one site group, which older versions could make more of.
 */
export function MarkName({ mark, nth }: { readonly mark: Mark; readonly nth: number }): ReactNode {
  if (mark.label) return <UserText text={mark.label} />;
  if (mark.target.kind === 'element') return <UserText text={mark.target.selector} />;
  return nth > 1 ? `${t('optionsWholePage')} ${nth}` : t('optionsWholePage');
}

/** One line for the open mark (REQ-OPT-003): `label · Element · #app · Outline, Ribbon`. */
export function MarkSummary({ mark }: { readonly mark: Mark }): ReactNode {
  const effects = effectsOn(mark.effects).map((name) => t(EFFECT_NAMES[name]));
  return (
    <span data-summary>
      {mark.label && (
        <>
          <UserText text={mark.label} />
          {SEPARATOR}
        </>
      )}
      {mark.target.kind === 'page' ? (
        t('optionsWholePage')
      ) : (
        <>
          {t('optionsTargetElement')}
          {SEPARATOR}
          <UserText text={mark.target.selector} />
        </>
      )}
      {SEPARATOR}
      {effects.join(', ')}
    </span>
  );
}
