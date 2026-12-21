export const sample = (): string =>
  `<div style="display:grid;gap:14px"><div data-tk="notice" data-kind="error" role="alert"><span data-part="mark" aria-hidden="true"></span><div data-part="content"><p data-part="title"><span data-part="word">Error: </span>The rooms did not load</p><div data-part="text">Check the network and try again.</div><div data-part="actions"><button type="button" data-tk="button" data-look="line" data-scale="s">Retry</button></div></div></div><div data-tk="empty"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"></path></svg><p data-part="title">No rooms yet</p><div data-part="text">Add the first one to plan its wall.</div><div data-part="actions"><button type="button" data-tk="button">Add a room</button></div></div></div>`;

export function start(): () => void {
  return () => {};
}
