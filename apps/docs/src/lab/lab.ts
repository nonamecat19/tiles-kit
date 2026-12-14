import { h } from '../ui/index.ts';
import type { Child } from '../ui/index.ts';

export interface LabParts {
  label: string;
  stage: Child[];
  controls?: Child[];
  output?: Child[];
}

export const lab = ({ controls = [], stage, output = [], label }: LabParts): HTMLElement =>
  h(
    'section',
    { class: 'lab', 'aria-label': label, 'data-controls': controls.length > 0 },
    controls.length ? h('div', { class: 'lab-controls' }, ...controls) : null,
    h('div', { class: 'lab-stage' }, ...stage),
    output.length ? h('div', { class: 'lab-output' }, ...output) : null,
  );
