import { describe, expect, it, vi } from 'vitest';
import type { GlassPane, PaneHooks } from './glass-pane';
import { runPicker } from './picker';

/** A pane that records what the session asks of it. */
function aFakePane() {
  let hooks: PaneHooks | undefined;
  const pane: GlassPane = {
    root: document.createElement('div'),
    highlight: vi.fn(),
    hideHint: vi.fn(),
    dispose: vi.fn(),
  };
  const createPane = (given: PaneHooks) => {
    hooks = given;
    return pane;
  };
  return { pane, createPane, hooks: () => hooks as PaneHooks };
}

describe('REQ-PICK-002 the keyboard hint only shows while picking', () => {
  it('keeps the hint while hovering and takes it off once an element is selected', () => {
    const { pane, createPane, hooks } = aFakePane();
    const target = document.createElement('button');
    runPicker({ createPane, onSelect: vi.fn(), onEnd: vi.fn() });
    hooks().onHover(target);
    expect(pane.hideHint).not.toHaveBeenCalled();
    hooks().onSelect(target);
    expect(pane.hideHint).toHaveBeenCalledTimes(1);
  });
});
