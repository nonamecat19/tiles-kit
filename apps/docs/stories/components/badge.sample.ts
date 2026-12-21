export const sample = (): string =>
  `<div class="demo-row"><span data-tk="badge" data-look="soft" data-kind="done"><span data-part="mark" aria-hidden="true"></span>Active</span><span data-tk="badge">3</span><span data-tk="badge" data-look="hot">New</span><span data-tk="dot" role="img" aria-label="Service is down" data-kind="error"></span><kbd data-tk="kbd">Ctrl</kbd></div>`;

export function start(): () => void {
  return () => {};
}
