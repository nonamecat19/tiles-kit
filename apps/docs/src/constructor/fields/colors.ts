import { TONES } from '@tiles-kit/themes';
import type { Mode, StatusKind, ThemePlace, Tone } from '@tiles-kit/themes';
import { h } from '../../ui/index.ts';
import type { Probes } from '../probes.ts';
import { bodyToken, current, isChanged, safeVar } from '../state.ts';
import type { Bench } from './controls.ts';

type Property = 'color' | 'background';
type Spot = readonly [ThemePlace, string];

function swatch(
  { session, onSync }: Bench,
  label: string,
  property: Property,
  where: () => Spot,
  painted: () => string,
): HTMLElement {
  const dot = h('input', { type: 'color', 'aria-label': label });
  const field = h('input', { type: 'text', 'aria-label': `${label}, CSS value`, spellcheck: 'false' });
  const element = h('div', { class: 'maker-swatch' }, dot, field);
  dot.addEventListener('input', () => {
    const [place, name] = where();
    session.set(place, name, dot.value, label);
  });
  dot.addEventListener('change', () => session.closeGroup());
  field.addEventListener('change', () => {
    const [place, name] = where();
    const value = field.value.trim();
    const good = value === '' || (safeVar(name, value) && CSS.supports(property, value));
    field.setAttribute('aria-invalid', String(!good));
    if (good) session.set(place, name, value || undefined);
  });
  onSync(() => {
    const [place, name] = where();
    dot.value = painted();
    if (document.activeElement !== field) {
      field.value = current(session.now, place, name) ?? painted();
      field.title = field.value;
      field.removeAttribute('aria-invalid');
    }
    element.toggleAttribute('data-changed', isChanged(session.now, place, name));
  });
  return element;
}

function colorRow(
  bench: Bench,
  label: string,
  text: string,
  property: Property,
  where: (of: Mode) => Spot,
  painted: (of: Mode) => string,
): HTMLElement {
  const side = (of: Mode) =>
    swatch(
      bench,
      `${label}, ${of}`,
      property,
      () => where(of),
      () => painted(of),
    );
  return h('div', { class: 'maker-color' }, h('span', {}, text), side('light'), side('dark'));
}

function toneRows(bench: Bench, probes: Probes, tone: Tone): HTMLElement {
  const at =
    (name: string) =>
    (of: Mode): Spot => [{ kind: 'tones', mode: of, tone }, name];
  const label = `Tone ${tone}`;
  return h(
    'fieldset',
    { class: 'maker-colors' },
    h('legend', {}, label),
    colorRow(
      bench,
      `${label}, body`,
      'Body',
      'background',
      (of) => at(bodyToken(bench.session.now.base, tone))(of),
      (of) => probes.body(of, tone),
    ),
    colorRow(bench, `${label}, text`, 'Text', 'color', at('--tk-ink'), (of) => probes.ink(of, tone)),
    colorRow(bench, `${label}, muted text`, 'Muted', 'color', at('--tk-mu'), (of) => probes.muted(of, tone)),
  );
}

const STATUSES = { done: 'Done', warning: 'Warning', error: 'Error' } as const satisfies Record<StatusKind, string>;

function statusRows(bench: Bench, probes: Probes): HTMLElement {
  const at =
    (name: string) =>
    (of: Mode): Spot => [{ kind: 'root', mode: of }, name];
  return h(
    'fieldset',
    { class: 'maker-colors' },
    h('legend', {}, 'Status'),
    ...(Object.keys(STATUSES) as StatusKind[]).flatMap((kind) => {
      const label = STATUSES[kind];
      return [
        colorRow(bench, `${label}, fill`, label, 'color', at(`--tk-${kind}`), (of) => probes.status(of, kind).fill),
        colorRow(
          bench,
          `${label}, text on it`,
          'Text on it',
          'color',
          at(`--tk-on${kind}`),
          (of) => probes.status(of, kind).on,
        ),
      ];
    }),
  );
}

export function colors(bench: Bench, probes: Probes): HTMLElement[] {
  const pageRow = (label: string, name: string, painted: (of: Mode) => string) =>
    colorRow(bench, label, label, 'color', (of) => [{ kind: 'root', mode: of }, name], painted);
  return [
    h(
      'div',
      { class: 'maker-color maker-colors-head', 'aria-hidden': 'true' },
      h('span'),
      h('span', {}, 'Light'),
      h('span', {}, 'Dark'),
    ),
    pageRow('Page', '--tk-ground', probes.ground),
    pageRow('Text', '--tk-ink0', probes.pageInk),
    pageRow('Accent', '--tk-hot', probes.accent),
    ...TONES.map((tone) => toneRows(bench, probes, tone)),
    statusRows(bench, probes),
  ];
}
