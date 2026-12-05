import { field, textarea } from '@tiles-kit/components';
import { unique } from './markup.ts';

export function sample(): string {
  const id = unique('note');
  return `<div data-tk="field">
  <label for="${id}">Note</label>
  <textarea id="${id}" data-tk="input" data-rows="2" maxlength="120" placeholder="What is this wall for?"></textarea>
  <p data-part="count"></p>
</div>`;
}

export function start(root: HTMLElement): () => void {
  const areas = [...root.querySelectorAll<HTMLTextAreaElement>('textarea[data-tk="input"]')];
  const parts = areas.flatMap((area) => {
    const parent = area.closest<HTMLElement>('[data-tk="field"]');
    return [...(parent ? [field(parent)] : []), textarea(area)];
  });
  return () => parts.reverse().forEach((part) => part.destroy());
}
