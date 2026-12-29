// Slide 5 of the store images (store-slides.ts): the mark editor's controls (colours, effect chips
// and the chosen effect's settings) on one sheet, beside the live preview.
import { CHROME, FRAME, frame, header, place, type Shots, VIEW } from './store-art';
import type { Copy } from './store-copy';
import { around, type Composed, choices, WIDE } from './store-slide-parts';

const SHEET = 'border:2px solid var(--line);border-radius:3px;box-shadow:0 3px 0 var(--edge)';

/** The editor's controls as large as the frame allows, and the live preview beside them. */
export function options(c: Copy['options'], { controls, preview }: Shots['options']): Composed {
  const [x, y, width, height] = [FRAME.margin + CHROME.x, VIEW.top, WIDE, VIEW.height];
  const scale = Math.min(1.4, (height - 40) / controls.height, (width * 0.6) / controls.width);
  const [left, top] = [24, (height - controls.height * scale) / 2];
  // Room for a note above the preview, and for one between the two sheets.
  const previewScale = (height - 190) / preview.height;
  const previewLeft = width - 30 - preview.width * previewScale;
  const previewTop = height - 30 - preview.height * previewScale;
  const panel = place(controls, x + left, y + top, scale).at('panel');
  const figure = place(preview, x + previewLeft, y + previewTop, previewScale).at('figure');
  const body = `<div style="position:absolute;inset:0;background:var(--board)"></div>${place(controls, 0, 0, scale).img(left, top, SHEET)}${place(preview, 0, 0, previewScale).img(previewLeft, previewTop, SHEET)}`;
  const steps: [number, number][] = [
    [0, 0],
    [0, 20],
  ];
  const above: [number, number] = [figure.x + figure.width / 2, figure.y - 70];
  const beside: [number, number] = [panel.x + panel.width + 58, panel.y + 60];
  return {
    body: `${header(c.head, c.sub)}${frame(x, y, width, height, controls, body)}`,
    notes: [
      choices(panel, c.effects, around(beside, steps), 'left', 1.5),
      choices(figure, c.preview, around(above, steps), 'down'),
    ],
    targets: [panel, figure],
    avoid: [],
  };
}
