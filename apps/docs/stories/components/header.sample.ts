export const sample = (): string =>
  `<div style="display:grid;gap:14px"><div data-tk="header"><div data-part="text"><h3 data-part="title">Rooms</h3><p data-part="note">Every wall you have planned.</p></div><div data-part="actions"><button type="button" data-tk="button" data-scale="s">Add</button></div></div><hr data-tk="divider"><div data-tk="divider"><span>or</span></div></div>`;

export function start(): () => void {
  return () => {};
}
