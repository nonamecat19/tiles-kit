export const sample = (): string =>
  `<div class="demo-row"><div data-tk="stat"><span data-part="caption">Tiles laid</span><span data-part="value">1,284</span><span data-part="delta" data-trend="up"><span data-part="word">Up </span><span>12%</span></span><span data-part="icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 8v4l3 2"></path></svg></span></div><div data-tk="stat"><span data-part="caption">Hours left</span><span data-part="value">6</span><span data-part="delta" data-trend="down"><span data-part="word">Down </span><span>2 h</span></span></div></div>`;

export function start(): () => void {
  return () => {};
}
