export const sample = (): string =>
  `<div data-tk="card"><div data-tk="header" data-scale="s"><div data-part="text"><h3 data-part="title">Kitchen</h3><p data-part="note">Four tiles</p></div><div data-part="actions"><button type="button" data-tk="button" data-look="soft" data-scale="s">Edit</button></div></div><div data-part="body">The wall by the window is ready.</div><div data-part="footer">Changed today</div></div>`;

export function start(): () => void {
  return () => {};
}
