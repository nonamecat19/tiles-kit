import { segmentsHtml, startAll } from '../../src/showcase/controls.ts';

export const sample = (): string => segmentsHtml('View', ['Day', 'Week', 'Month'], { selected: 1 });

export const start = startAll();
