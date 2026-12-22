import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { outDir, targets } from './targets';

/** The scripts popup.html loads before it can show anything. */
function popupScripts(dir: string): string[] {
  const html = readFileSync(path.join(dir, 'popup.html'), 'utf8');
  return [...html.matchAll(/(?:src|href)="\/([^"]+\.js)"/g)].map(([, file = '']) => file);
}

/**
 * Gzipped budgets for code injected into web pages (REQ-NFR-002), for the background worker, which
 * the browser parses again on every wake (D-285), and for the popup, parsed on every open (D-305).
 */
const budgets = [
  { name: 'background', files: () => ['background.js'], limitKb: 60 },
  { name: 'marker', files: () => ['marker.js'], limitKb: 25 },
  { name: 'picker', files: () => ['picker.js'], limitKb: 20 },
  { name: 'popup', files: popupScripts, limitKb: 110 },
];

const gzipKb = (file: string) => gzipSync(readFileSync(file), { level: 9 }).length / 1024;

describe.each(targets())('%s scripts', (target) => {
  describe('REQ-NFR-002 stay within their gzip size budget', () => {
    const dir = outDir(target);
    const rows = budgets.map(({ name, files, limitKb }) => ({
      name,
      limitKb,
      kb: files(dir).reduce((sum, file) => sum + gzipKb(path.join(dir, file)), 0),
    }));

    it('finds the popup scripts', () => {
      expect(popupScripts(dir)).not.toEqual([]);
    });

    it.each(rows)('$name ≤ $limitKb KB gzip', ({ kb, limitKb }) => {
      expect(kb).toBeLessThanOrEqual(limitKb);
    });

    // Shows the sizes on the CI run page.
    if (process.env.GITHUB_STEP_SUMMARY) {
      const table = rows.map(
        (r) => `| ${target} | ${r.name} | ${r.kb.toFixed(2)} KB | ${r.limitKb} KB |`,
      );
      appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        ['| Target | Script | Gzip | Budget |', '| --- | --- | --- | --- |', ...table, ''].join(
          '\n',
        ),
      );
    }
  });
});
