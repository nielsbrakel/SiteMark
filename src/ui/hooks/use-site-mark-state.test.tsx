import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { StateAnswer } from '../../app/protocol';
import type { SiteMarkState } from '../../core/model/schema';
import { err, ok, type Result } from '../../core/result';
import { aState } from '../../core/testing/builders';
import type { StateSource } from './state-source';
import { useSiteMarkState } from './use-site-mark-state';

const KEY = 'sitemark:state';

/** A background that answers `getState` with `reply()` and records the messages it got. */
function background(reply: () => unknown) {
  const received: unknown[] = [];
  fakeBrowser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    received.push(message);
    sendResponse(reply());
    return true;
  });
  return received;
}

const answer = (state: SiteMarkState): StateAnswer => ({ mode: 'normal', state });
const ready = (state: SiteMarkState) => ({ status: 'ready', state, isRecovered: false });

/** A background whose loaded state changes with each `store`, like the real one. */
function storingBackground(initial: StateAnswer) {
  let current = initial;
  background(() => ok(current));
  return (next: StateAnswer) =>
    act(async () => {
      current = next;
      await fakeBrowser.storage.local.set({ [KEY]: next });
    });
}

async function settled(source?: StateSource) {
  const view = renderHook(() => useSiteMarkState(source));
  expect(view.result.current).toEqual({ status: 'loading' });
  await waitFor(() => expect(view.result.current.status).not.toBe('loading'));
  return view;
}

describe('REQ-SEC-001 REQ-DATA-007 useSiteMarkState: a read-only view of the state, pushed live', () => {
  it("shows the background's state from getState and writes nothing", async () => {
    const state = aState({ revision: 3 });
    await fakeBrowser.storage.local.set({ [KEY]: state });
    const received = background(() => ok(answer(state)));
    const set = vi.spyOn(fakeBrowser.storage.local, 'set');
    const { result } = await settled();
    expect(result.current).toEqual(ready(state));
    expect(received).toEqual([{ type: 'getState' }]);
    expect(set).not.toHaveBeenCalled();
  });

  it('shows the defaults the background answers with before anything is stored', async () => {
    const state = aState({ siteGroups: [] });
    background(() => ok(answer(state)));
    const { result } = await settled();
    expect(result.current).toEqual(ready(state));
  });

  it('follows each state the background stores', async () => {
    const store = storingBackground(answer(aState({ revision: 3 })));
    const { result } = await settled();
    const next = aState({ revision: 4, settings: { theme: 'dark' } });
    await store(answer(next));
    expect(result.current).toEqual(ready(next));
  });

  it('keeps the newest revision when an older answer arrives late', async () => {
    const newest = aState({ revision: 5 });
    const answers: ((reply: Result<StateAnswer, never>) => void)[] = [];
    const pushes: (() => void)[] = [];
    const source: StateSource = {
      getState: () => new Promise((resolve) => answers.push(resolve)),
      readStored: async () => undefined,
      watch: (listener) => {
        pushes.push(listener);
        return () => undefined;
      },
    };
    const { result } = renderHook(() => useSiteMarkState(source));
    await waitFor(() => expect(answers).toHaveLength(1));
    act(() => pushes.at(-1)?.());
    await act(async () => answers[1]?.(ok(answer(newest))));
    await act(async () => answers[0]?.(ok(answer(aState({ revision: 4 })))));
    expect(result.current).toEqual(ready(newest));
  });

  it('is read-only when the stored data comes from a newer SiteMark', async () => {
    const store = storingBackground({ mode: 'readOnly', schemaVersion: 2 });
    const { result } = await settled();
    expect(result.current).toEqual({ status: 'readOnly', schemaVersion: 2 });
    await store({ mode: 'readOnly', schemaVersion: 3 });
    expect(result.current).toEqual({ status: 'readOnly', schemaVersion: 3 });
  });

  it('shows the defaults as recovered while the stored data is unreadable, until a save', async () => {
    const store = storingBackground(answer(aState({ revision: 3 })));
    const { result } = await settled();
    const defaults = aState({ revision: 0, siteGroups: [] });
    await store({ mode: 'recovered', state: defaults });
    expect(result.current).toEqual({ status: 'ready', state: defaults, isRecovered: true });
    const saved = aState({ revision: 1 });
    await store(answer(saved));
    expect(result.current).toEqual(ready(saved));
  });

  it('ignores a removed key', async () => {
    const state = aState();
    background(() => ok(answer(state)));
    const { result } = await settled();
    await act(() => fakeBrowser.storage.local.remove(KEY));
    expect(result.current).toEqual(ready(state));
  });

  it('ignores changes to other keys', async () => {
    const state = aState();
    background(() => ok(answer(state)));
    const { result } = await settled();
    await act(() => fakeBrowser.storage.local.set({ 'sitemark:backup:0': { raw: 1 } }));
    expect(result.current).toEqual(ready(state));
  });

  it('reports noReceiver when the background does not answer', async () => {
    const { result } = await settled();
    expect(result.current).toEqual({ status: 'error', error: 'noReceiver' });
  });

  it('passes a refusal through', async () => {
    background(() => err('messageRefused'));
    const { result } = await settled();
    expect(result.current).toEqual({ status: 'error', error: 'messageRefused' });
  });

  it('stops watching when the page unmounts', async () => {
    const unsubscribe = vi.fn();
    const source: StateSource = {
      getState: async () => ok(answer(aState())),
      readStored: async () => undefined,
      watch: () => unsubscribe,
    };
    const { unmount } = await settled(source);
    unmount();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });
});
