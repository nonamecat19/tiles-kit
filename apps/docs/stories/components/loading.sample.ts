export const sample = (): string =>
  `<div style="display:grid;gap:18px"><span data-tk="spinner" role="status"><span data-part="label">Looking for tiles</span></span><div data-tk="loading" role="status" aria-busy="true"><span data-part="word">Loading people</span><div style="display:flex;gap:12px;align-items:center"><span data-tk="skeleton" data-shape="circle" aria-hidden="true"></span><div style="flex:1"><span data-tk="skeleton" data-shape="line" aria-hidden="true" style="width:48%"></span><span data-tk="skeleton" data-shape="line" aria-hidden="true"></span></div></div></div></div>`;

export function start(): () => void {
  return () => {};
}
