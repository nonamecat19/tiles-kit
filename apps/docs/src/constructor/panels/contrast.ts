import { AA, PARTS, passes, text, verdict } from '../../contrast/index.ts';
import type { Reading } from '../../contrast/index.ts';
import { h } from '../../ui/index.ts';
import type { Bench } from '../fields/controls.ts';
import type { Probes } from '../probes.ts';

const line = (r: Reading): string =>
  `${r.mode === 'dark' ? 'Dark' : 'Light'}, tone ${r.tone}${r.guest ? ', guest' : ''}, ${PARTS[r.part]}: ${text(r.range)}, ${verdict(r.range)}`;

export function contrastPanel({ onSync }: Bench, probes: Probes): HTMLElement {
  const element = h('div', { class: 'maker-warnings doc-note', role: 'status' });
  onSync(() => {
    const bad = probes.readings().filter((r) => !passes(r.range));
    const next = bad.map(line).join('\n');
    if (element.dataset['now'] === next && element.childNodes.length) return;
    element.dataset['now'] = next;
    element.replaceChildren(
      ...(bad.length
        ? [
            h('strong', { class: 'doc-bad' }, `Contrast below ${AA}: ${bad.length}`),
            h('ul', {}, ...bad.map((r) => h('li', {}, line(r)))),
          ]
        : [h('span', { class: 'doc-good' }, `Text contrast is at least ${AA} in both versions.`)]),
    );
  });
  return element;
}
