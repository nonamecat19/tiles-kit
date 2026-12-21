export const sample = (): string =>
  `<div class="demo-row"><button type="button" data-tk="chip" aria-pressed="true"><span data-part="label">Remote</span></button><button type="button" data-tk="chip" aria-pressed="false"><span data-part="label">Office</span></button><span data-tk="chip"><span data-part="label">React</span><button type="button" data-part="remove" aria-label="Remove React"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"></path></svg></button></span></div>`;

export function start(root: HTMLElement): () => void {
  const off = new AbortController();
  root.addEventListener(
    'click',
    (event) => {
      const chip = (event.target as Element).closest('button[data-tk="chip"]');
      chip?.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
    },
    { signal: off.signal },
  );
  return () => off.abort();
}
