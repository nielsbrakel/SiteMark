import '@/styles/base.css';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import type { Hex } from '@/core/model/schema';
import en from '../../../../public/_locales/en/messages.json';
import { byRole } from '../../../../tests/unit/queries';
import { MarkWorkbench } from './MarkWorkbench';
import { TranslateContext } from './translate';

// Real layout (D-307): the preview beside or above the controls, and in view while they scroll.

afterEach(() => {
  cleanup();
  scrollTo(0, 0);
  document.body.removeAttribute('style');
});

async function open(width: number, height: number) {
  await page.viewport(width, height);
  render(
    <TranslateContext value={(key) => en[key].message}>
      <MarkWorkbench
        target="page"
        color={'#c93a2e' as Hex}
        textColor="auto"
        effects={{ ribbon: { text: 'PROD', corner: 'top-right' } }}
        groupName="Production"
        onSave={async () => undefined}
        preview={<figure aria-label="Preview" />}
      />
    </TranslateContext>,
  );
  byRole('figure', { name: 'Preview' }).style.setProperty('height', '200px');
  document.body.style.setProperty('padding-block-end', '2000px');
}

const box = (el: Element) => el.getBoundingClientRect();
const preview = () => box(byRole('figure', { name: 'Preview' }));
const chips = () => box(byRole('tablist', { name: 'Effects' }));

describe('REQ-OPT-003 REQ-MARK-013 the preview stays next to what you change', () => {
  it('sits beside the controls when there is room', async () => {
    await open(1000, 800);
    expect(preview().right).toBeLessThanOrEqual(chips().left);
    expect(preview().top).toBeLessThan(chips().bottom);
  });

  it('sits above the controls when narrow, and stays in view while they scroll', async () => {
    await open(360, 740);
    expect(preview().bottom).toBeLessThanOrEqual(chips().top);
    const start = preview().top;
    scrollTo(0, 150);
    expect(preview().top).toBeGreaterThanOrEqual(0);
    expect(preview().top).toBeGreaterThan(start - 150);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);
  });

  it('scrolls away in a short window, so it never covers the controls (WCAG 1.4.10)', async () => {
    await open(360, 400);
    scrollTo(0, 300);
    expect(preview().bottom).toBeLessThanOrEqual(0);
  });

  it('puts the settings in two columns when there is room, and in one when narrow (D-308)', async () => {
    const text = () => box(byRole('textbox', { name: 'Ribbon text' }));
    const corner = () => box(byRole('radiogroup', { name: 'Ribbon corner' }));
    await open(1000, 800);
    expect(corner().left).toBeGreaterThan(text().right);
    cleanup();
    await open(360, 740);
    expect(corner().top).toBeGreaterThan(text().bottom);
  });

  it('keeps the chips in place when the settings under them change', async () => {
    await open(1000, 800);
    const before = chips();
    fireEvent.click(byRole('tab', { name: 'Favicon' }));
    expect(chips().toJSON()).toEqual(before.toJSON());
  });
});
