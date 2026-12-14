import { unique } from '../../src/showcase/markup.ts';

export function sample(): string {
  const name = unique('seam');
  return `<div>
  <fieldset data-tk="choices">
    <legend>Rooms</legend>
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox" checked><span>Kitchen</span></label>
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox"><span>Bathroom</span></label>
  </fieldset>
  <fieldset data-tk="choices">
    <legend>Seam</legend>
    <label data-tk="choice"><input type="radio" data-tk="radio" name="${name}" value="thin" checked><span>Thin</span></label>
    <label data-tk="choice"><input type="radio" data-tk="radio" name="${name}" value="wide"><span>Wide</span></label>
  </fieldset>
</div>`;
}

export function start(_root: HTMLElement): () => void {
  return () => undefined;
}
