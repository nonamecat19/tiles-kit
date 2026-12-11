export const CLOCK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><path d="M12 8v4l3 2"></path></svg>';
export const HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"></path></svg>';

export const body = (name: string, note = ''): string =>
  `<span data-part="body"><span data-part="name">${name}</span>${note && `<span data-part="note">${note}</span>`}</span>`;

export const sample = (): string => `<ul role="list" data-tk="list" aria-label="Rooms">
  <li><button type="button" data-part="row" aria-current="true">${HOME}${body('Kitchen', 'Four tiles')}<span data-part="end">12 min</span></button></li>
  <li><button type="button" data-part="row">${CLOCK}${body('Hall', 'Two tiles')}<span data-part="end">5 min</span></button></li>
  <li><label data-part="row"><input type="checkbox" data-tk="checkbox" checked>${body('Buy grout')}</label></li>
</ul>`;

export function start(root: HTMLElement): () => void {
  const off = new AbortController();
  root.addEventListener(
    'click',
    (e) => {
      const row = (e.target as Element).closest('button[data-part="row"]');
      if (!row) return;
      for (const each of root.querySelectorAll('button[data-part="row"]')) each.removeAttribute('aria-current');
      row.setAttribute('aria-current', 'true');
    },
    { signal: off.signal },
  );
  return () => off.abort();
}
