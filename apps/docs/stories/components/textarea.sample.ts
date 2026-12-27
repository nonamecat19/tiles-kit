import { mount } from '@tiles-kit/components';
import { unique } from '../../src/showcase/markup.ts';

export function sample(): string {
  const id = unique('note');
  return `<div data-tk="field">
  <label for="${id}">Note</label>
  <textarea id="${id}" data-tk="input" data-rows="2" maxlength="120" placeholder="What is this wall for?"></textarea>
  <p data-part="count"></p>
</div>`;
}

export function start(root: HTMLElement): () => void {
  const page = mount(root);
  return () => page.destroy();
}
