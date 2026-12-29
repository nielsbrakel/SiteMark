/** True when the focused element went away and focus fell back to the page (WCAG 2.4.3). */
export function isFocusLost(): boolean {
  return document.activeElement === null || document.activeElement === document.body;
}
