/** Returns true when the click should not trigger “open listing” row/card navigation. */
export function shouldIgnoreListingSurfaceClick(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return true;
  return Boolean(
    target.closest('a, button, input, textarea, select, [data-no-listing-nav]'),
  );
}
