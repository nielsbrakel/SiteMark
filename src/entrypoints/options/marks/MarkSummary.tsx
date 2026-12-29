import { Fragment, type ReactNode } from 'react';
import type { Mark } from '@/core/model/schema';
import { markSummaryParts, SEPARATOR } from './mark-summary';

/** A mark's summary line, with its user text out of reach of page translators (REQ-I18N-003). */
export function MarkSummary({ mark }: { readonly mark: Mark }): ReactNode {
  return markSummaryParts(mark).map((part, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one line never move.
    <Fragment key={index}>
      {index > 0 && SEPARATOR}
      {part.isUserText ? <span translate="no">{part.text}</span> : part.text}
    </Fragment>
  ));
}
