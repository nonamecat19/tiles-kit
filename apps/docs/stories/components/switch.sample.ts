export function sample(): string {
  return `<div>
  <label data-tk="choice"><span>Snap to the grid</span><input type="checkbox" role="switch" data-tk="switch" checked></label>
  <label data-tk="choice"><span>Show the seams</span><input type="checkbox" role="switch" data-tk="switch"></label>
</div>`;
}

export function start(_root: HTMLElement): () => void {
  return () => undefined;
}
