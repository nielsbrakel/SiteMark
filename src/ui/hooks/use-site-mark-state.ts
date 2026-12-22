import { useEffect, useState } from 'react';
import { browserStateSource, type StateSource } from './state-source';
import { newerView, type SiteMarkStateView, viewOfReply } from './state-view';

/**
 * The state for the popup and options page (plan §3): the background's `getState` answer on mount
 * and again after every change of the stored state. A page never writes (D-220) and changes things
 * with `useCommand`.
 */
export function useSiteMarkState(source: StateSource = browserStateSource): SiteMarkStateView {
  const [view, setView] = useState<SiteMarkStateView>({ status: 'loading' });
  useEffect(() => {
    let isCurrent = true;
    const refresh = async () => {
      const next = viewOfReply(await source.getState());
      if (isCurrent) setView((current) => newerView(current, next));
    };
    const unwatch = source.watch(() => void refresh());
    void refresh();
    return () => {
      isCurrent = false;
      unwatch();
    };
  }, [source]);
  return view;
}
