import { isThemeName, presets, themeToCss } from '@tiles-kit/themes';
import type { Mode } from '@tiles-kit/themes';
import { demoWall } from '../demo/index.ts';
import { track } from '../story/index.ts';
import { MODES, choice, copy, h, p } from '../ui/index.ts';
import './constructor.css';
import { colors } from './fields/colors.ts';
import { controls } from './fields/controls.ts';
import type { Bench } from './fields/controls.ts';
import { MOTION_FIELDS, SHAPE_FIELDS, TYPE_FIELDS } from './fields/list.ts';
import { codePanel } from './panels/code.ts';
import { contrastPanel } from './panels/contrast.ts';
import { pastePanel } from './panels/paste.ts';
import { createProbes } from './probes.ts';
import { createSession } from './session.ts';
import { baseTheme, build, countChanges, design, encode } from './state.ts';

export interface ConstructorOptions {
  state: string;
  mode: Mode;
  onState: (state: string) => void;
  link: (state: string) => string;
}

export interface Constructor {
  element: HTMLElement;
  load(state: string): void;
}

const NAME = 'tiles-kit-constructor';

const group = (title: string, open: boolean, ...children: (Node | string)[]) =>
  h('details', { class: 'maker-group', open }, h('summary', {}, title), h('div', { class: 'maker-body' }, ...children));

export function createConstructor(options: ConstructorOptions): Constructor {
  const session = createSession({ state: options.state, onState: options.onState });
  const syncs: (() => void)[] = [];
  const bench: Bench = { session, onSync: (run) => void syncs.push(run) };
  const label = () => baseTheme(session.now).label ?? session.now.base;
  const css = () => themeToCss(build(session.now, NAME));
  const setBase = (base: string) => {
    if (isThemeName(base)) session.put({ ...session.now, base });
  };
  let frame = 0;

  const style = document.head.appendChild(h('style', { 'data-tiles-kit': 'constructor' }, css()));
  const demo = demoWall({
    theme: NAME,
    themeLabel: label(),
    mode: options.mode,
    onMode: (next) => setMode(next),
    onTheme: (_, step) => {
      const names = Object.keys(presets);
      setBase(names[(names.indexOf(session.now.base) + step + names.length) % names.length]!);
    },
  });
  const probes = createProbes(NAME);

  const baseSelect = h(
    'select',
    { class: 'doc-input' },
    ...Object.values(presets).map((x) => h('option', { value: x.name }, x.label ?? x.name)),
  );
  baseSelect.addEventListener('change', () => setBase(baseSelect.value));
  bench.onSync(() => (baseSelect.value = session.now.base));

  const undo = h('button', { type: 'button', class: 'doc-btn', title: 'Ctrl+Z' }, 'Undo');
  const redo = h('button', { type: 'button', class: 'doc-btn', title: 'Ctrl+Shift+Z' }, 'Redo');
  const reset = h('button', { type: 'button', class: 'doc-btn' }, 'Reset changes');
  const share = h('button', { type: 'button', class: 'doc-btn' }, 'Copy link');
  const message = h('p', { class: 'maker-message doc-soft', role: 'status' });
  undo.addEventListener('click', () => session.undo());
  redo.addEventListener('click', () => session.redo());
  reset.addEventListener('click', () => session.put(design(session.now.base)));
  share.addEventListener('click', async () => {
    message.textContent = (await copy(options.link(encode(session.now)))) ? 'Link copied.' : 'Could not copy the link.';
  });
  bench.onSync(() => {
    undo.disabled = !session.canUndo;
    redo.disabled = !session.canRedo;
    reset.disabled = countChanges(session.now) === 0;
  });

  const modes = choice('Version', MODES, options.mode, (next) => setMode(next));
  const setMode = (next: Mode) => {
    modes.set(next);
    demo.demo.setMode(next);
  };
  const widths = choice(
    'Width',
    [
      ['', 'Full'],
      ['390px', '390'],
      ['600px', '600'],
      ['800px', '800'],
      ['1100px', '1100'],
    ],
    '',
    (width) => (demo.style.width = width),
  );
  const shuffle = h('button', { type: 'button', class: 'doc-btn' }, 'Rearrange tiles');
  shuffle.addEventListener('click', () => {
    const saved = demo.demo.wall.save();
    demo.demo.wall.load({ ...saved, order: [...saved.order.slice(4), ...saved.order.slice(0, 4)] });
  });

  const element = h(
    'div',
    {},
    h('div', { class: 'doc-bar' }, undo, redo, reset, share, message),
    h(
      'div',
      { class: 'maker' },
      h(
        'div',
        { class: 'maker-controls', role: 'group', 'aria-label': 'Theme settings' },
        h('label', { class: 'doc-field' }, 'Base preset', baseSelect),
        group('Shape', true, ...controls(bench, SHAPE_FIELDS)),
        group('Motion', false, ...controls(bench, MOTION_FIELDS)),
        group('Type', false, ...controls(bench, TYPE_FIELDS)),
        group(
          'Colors',
          true,
          ...colors(bench, probes),
          p(
            'An empty field restores the preset value. A field takes any CSS color, and a body also takes a gradient.',
            'doc-soft',
          ),
        ),
        group('Paste CSS', false, ...pastePanel(session)),
      ),
      h(
        'div',
        {},
        h('div', { class: 'doc-bar', style: 'margin-top:0' }, modes.element, widths.element, shuffle),
        h('div', { class: 'maker-view', tabindex: 0, role: 'region', 'aria-label': 'Wall preview' }, demo),
        h('h2', { style: 'margin-top:28px' }, 'Contrast'),
        contrastPanel(bench, probes),
        h('h2', { style: 'margin-top:28px' }, 'Code'),
        ...codePanel(bench),
      ),
    ),
    ...probes.elements,
  );

  const sync = () => {
    frame = 0;
    const next = css();
    if (style.textContent !== next) {
      style.textContent = next;
      demo.demo.wall.refresh();
    }
    demo.demo.setTheme(NAME, label());
    for (const run of syncs) run();
  };
  const later = () => {
    frame ||= requestAnimationFrame(sync);
  };
  session.onChange(later);

  element.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.code !== 'KeyZ') return;
    if ((event.target as Element).matches('textarea,input[type="text"],input[type="number"]')) return;
    event.preventDefault();
    if (event.shiftKey) session.redo();
    else session.undo();
  });
  track(element, () => {
    cancelAnimationFrame(frame);
    session.destroy();
    demo.demo.destroy();
    style.remove();
  });
  later();

  return { element, load: (state) => session.load(state) };
}
