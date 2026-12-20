import { AA, PARTS, passes, text, verdict } from '../../contrast/index.ts';
import type { Reading } from '../../contrast/index.ts';
import { h } from '../../ui/index.ts';
import type { Bench } from '../fields/controls.ts';
import type { Probes, StatusReading } from '../probes.ts';

const version = (mode: Reading['mode']): string => (mode === 'dark' ? 'Dark' : 'Light');

const line = (r: Reading): string =>
  `${version(r.mode)}, tone ${r.tone}${r.guest ? ', guest' : ''}, ${PARTS[r.part]}: ${text(r.range)}, ${verdict(r.range)}`;

const statusLine = (r: StatusReading): string =>
  `${version(r.mode)}, status “${r.kind}”: ${text(r.range)}, ${verdict(r.range)}`;

export function contrastPanel({ onSync }: Bench, probes: Probes): HTMLElement {
  const element = h('div', { class: 'maker-warnings doc-note', role: 'status' });
  onSync(() => {
    const failed = (r: { range: Reading['range'] }) => !passes(r.range);
    const bad = [
      ...probes.readings().filter(failed).map(line),
      ...probes.statusReadings().filter(failed).map(statusLine),
    ];
    const next = bad.join('\n');
    if (element.dataset['now'] === next && element.childNodes.length) return;
    element.dataset['now'] = next;
    element.replaceChildren(
      ...(bad.length
        ? [
            h('strong', { class: 'doc-bad' }, `Contrast below ${AA}: ${bad.length}`),
            h('ul', {}, ...bad.map((one) => h('li', {}, one))),
          ]
        : [h('span', { class: 'doc-good' }, `Text contrast is at least ${AA} in both versions.`)]),
    );
  });
  return element;
}
