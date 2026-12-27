import { mount } from '@tiles-kit/components';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const id = unique('progress');
  return `<div style="display:grid;gap:18px">
  <div data-tk="measure"><label for="${id}">Upload</label><span data-part="value">64%</span><progress id="${id}" data-tk="progress" max="100" value="64"></progress></div>
  <div data-tk="measure"><label for="${id}-wait">Search</label><span data-part="value">Waiting</span><progress id="${id}-wait" data-tk="progress" data-scale="s"></progress></div>
  <div data-tk="ring" role="progressbar" aria-label="Backup" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72" style="--tk-progress:.72"><span data-part="value">72%</span></div>
</div>`;
};

export function start(root: HTMLElement): () => void {
  const page = mount(root, { progress: { waiting: 'Waiting' } });
  return () => page.destroy();
}
