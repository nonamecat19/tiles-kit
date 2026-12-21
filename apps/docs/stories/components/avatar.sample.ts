export const sample = (): string =>
  `<div class="demo-row"><span data-tk="avatar" role="img" aria-label="Ann Lee"><span aria-hidden="true">AL</span></span><span data-tk="avatar" role="img" aria-label="Max Rey" data-tone="b"><span aria-hidden="true">MR</span></span><span data-tk="avatar" data-square data-tone="a" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"></path></svg></span></div>`;

export function start(): () => void {
  return () => {};
}
