import { extendTheme, presets, resolveTheme, themeToCss } from '@tiles-kit/themes';
import type { Mode, Tone } from '@tiles-kit/themes';
import {
  AA,
  PARTS,
  TONES,
  demoWall,
  groundColors,
  passes,
  readTile,
  text,
  toHex,
  toRgba,
  track,
  verdict,
} from '../demo';
import type { Reading } from '../demo';
import { MODES, choice, codeBlock, copy, h, p } from '../demo/doc';
import './constructor.css';
import { JOINT, MOTION_SLIDERS, SHAPE_CHOICES, SHAPE_SLIDERS, TRAVEL, TYPE_SLIDERS } from './fields';
import type { ChoiceField, SliderField } from './fields';
import { history } from './history';
import { cssDiff, isThemeName, jsonDiff, tsDiff } from './output';
import { paste } from './paste';
import {
  basePreset,
  bodyToken,
  build,
  change,
  countChanges,
  current,
  decode,
  design,
  encode,
  isChanged,
  safeVar,
} from './state';
import type { Design, Place } from './state';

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
const ROOT: Place = { kind: 'vars', mode: 'light' };
type Output = 'css' | 'ts' | 'json';

let ids = 0;

export function createConstructor(options: ConstructorOptions): Constructor {
  const past = history<Design>(decode(options.state));
  const syncs: (() => void)[] = [];
  let mode = options.mode;
  let output: Output = 'css';
  let themeName = 'my-theme';
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let told = encode(past.now);
  let pending: string[] = [];

  const put = (next: Design, group?: string) => {
    if (encode(next) === encode(past.now)) return;
    past.put(next, group);
    later();
  };
  const set = (place: Place, name: string, value: string | undefined, group?: string) =>
    put(change(past.now, place, name, value), group);
  const original = (place: Place, name: string) => current(change(past.now, place, name, undefined), place, name);
  const backButton = (label: string, places: () => readonly (readonly [Place, string])[]) => {
    const button = h(
      'button',
      { type: 'button', class: 'maker-back', 'aria-label': `Restore: ${label}`, title: 'Restore the preset value' },
      '↺',
    );
    button.addEventListener('click', () =>
      put(places().reduce((state, [place, name]) => change(state, place, name, undefined), past.now)),
    );
    syncs.push(() =>
      button.toggleAttribute('data-off', !places().some(([place, name]) => isChanged(past.now, place, name))),
    );
    return button;
  };

  const style = document.head.appendChild(h('style', { 'data-tiles-kit': 'constructor' }));
  const demo = demoWall({
    theme: NAME,
    themeLabel: basePreset(past.now).label ?? past.now.base,
    mode,
    onMode: (next) => setMode(next),
    onTheme: (_, step) => {
      const names = Object.keys(presets);
      setBase(names[(names.indexOf(past.now.base) + step + names.length) % names.length]!);
    },
  });
  const view = h('div', { class: 'maker-view', tabindex: 0, role: 'region', 'aria-label': 'Wall preview' }, demo);

  const probe = (of: Mode) =>
    h(
      'div',
      { class: 'maker-probe', 'data-theme': NAME, 'data-mode': of, 'aria-hidden': 'true' },
      h('i', { 'data-page': true, style: 'background:var(--tk-ground);color:var(--tk-ink0)' }),
      h('i', { 'data-hot': true, style: 'color:var(--tk-hot)' }),
      ...TONES.flatMap((tone) =>
        [false, true].map((guest) =>
          h(
            'div',
            { 'data-tile': `${tone}${guest}`, 'data-tone': tone, 'data-slot': guest ? tone : undefined },
            h('span', { class: 'mu', style: 'color:var(--tk-mu,inherit)' }),
            h('span', { class: 'n', style: 'color:var(--tk-num-ink)' }),
          ),
        ),
      ),
    );
  const probes: Record<Mode, HTMLElement> = { light: probe('light'), dark: probe('dark') };

  const slider = (field: SliderField, place: Place = ROOT) => {
    const id = `maker-${++ids}`;
    const range = { min: field.min, max: field.max, step: field.step };
    const bar = h('input', { type: 'range', id, ...range });
    const box = h('input', { type: 'number', ...range, 'aria-label': `${field.label}, number` });
    const pick = (raw: string, group?: string) => {
      const n = Number(raw);
      if (raw === '' || !Number.isFinite(n)) return;
      const same = parseFloat(original(place, field.token) ?? '') === n;
      set(place, field.token, same ? undefined : `${n}${field.unit}`, group);
    };
    bar.addEventListener('input', () => pick(bar.value, field.token));
    bar.addEventListener('change', () => past.close());
    box.addEventListener('change', () => pick(String(Math.min(field.max, Math.max(field.min, Number(box.value))))));
    syncs.push(() => {
      const n = parseFloat(current(past.now, place, field.token) ?? '');
      const shown = Number.isFinite(n) ? String(n) : '';
      if (document.activeElement !== bar || bar.value !== shown) bar.value = shown;
      if (document.activeElement !== box) box.value = shown;
    });
    return h(
      'div',
      { class: 'maker-row' },
      h('label', { for: id }, `${field.label}${field.unit ? `, ${field.unit}` : ''}`),
      box,
      backButton(field.label, () => [[place, field.token]]),
      bar,
    );
  };

  const select = (field: ChoiceField) => {
    const made = choice(field.label, field.options, current(past.now, ROOT, field.token) ?? '', (value) =>
      set(ROOT, field.token, value),
    );
    syncs.push(() => made.set(current(past.now, ROOT, field.token) ?? ''));
    return h(
      'div',
      { class: 'maker-choice' },
      made.element,
      backButton(field.label, () => [[ROOT, field.token]]),
    );
  };

  const joint = () => {
    const kind = () => {
      const now = current(past.now, ROOT, '--tk-joint') ?? 'equal';
      return now === 'equal' || now === 'gap' ? now : 'px';
    };
    const px = slider(JOINT);
    const made = choice(
      'Seam',
      [
        ['equal', 'Like the corner'],
        ['gap', 'Like the gap'],
        ['px', 'Number'],
      ],
      kind(),
      (value) => set(ROOT, '--tk-joint', value === 'px' ? '16px' : value),
    );
    syncs.push(() => {
      made.set(kind());
      px.hidden = kind() !== 'px';
    });
    return [
      h(
        'div',
        { class: 'maker-choice' },
        made.element,
        backButton('Seam', () => [[ROOT, '--tk-joint']]),
      ),
      px,
    ];
  };

  const swatch = (
    label: string,
    of: Mode,
    property: 'color' | 'background',
    where: () => readonly [Place, string],
    painted: () => string,
  ) => {
    const full = `${label}, ${of === 'dark' ? 'dark' : 'light'}`;
    const dot = h('input', { type: 'color', 'aria-label': full });
    const field = h('input', { type: 'text', 'aria-label': `${full}, CSS value`, spellcheck: 'false' });
    const element = h('div', { class: 'maker-swatch' }, dot, field);
    dot.addEventListener('input', () => {
      const [place, name] = where();
      set(place, name, dot.value, full);
    });
    dot.addEventListener('change', () => past.close());
    field.addEventListener('change', () => {
      const [place, name] = where();
      const value = field.value.trim();
      const good = value === '' || (safeVar(name, value) && CSS.supports(property, value));
      field.setAttribute('aria-invalid', String(!good));
      if (good) set(place, name, value || undefined);
    });
    syncs.push(() => {
      const [place, name] = where();
      dot.value = painted();
      if (document.activeElement !== field) {
        field.value = current(past.now, place, name) ?? painted();
        field.title = field.value;
        field.removeAttribute('aria-invalid');
      }
      element.toggleAttribute('data-changed', isChanged(past.now, place, name));
    });
    return element;
  };

  const colorRow = (
    label: string,
    text: string,
    property: 'color' | 'background',
    where: (of: Mode) => readonly [Place, string],
    painted: (of: Mode) => string,
  ) =>
    h(
      'div',
      { class: 'maker-color' },
      h('span', {}, text),
      swatch(
        label,
        'light',
        property,
        () => where('light'),
        () => painted('light'),
      ),
      swatch(
        label,
        'dark',
        property,
        () => where('dark'),
        () => painted('dark'),
      ),
    );

  const styleOf = (of: Mode, selector: string, pseudo?: string) =>
    getComputedStyle(probes[of].querySelector(selector)!, pseudo);
  const hex = (color: string) => toHex(toRgba(color));
  const tileAt = (tone: Tone) => `[data-tone="${tone}"]:not([data-slot])`;
  const pageRow = (label: string, name: string, painted: (of: Mode) => string) =>
    colorRow(label, label, 'color', (of) => [{ kind: 'vars', mode: of }, name], painted);
  const toneRows = (tone: Tone) => {
    const at = (name: string) => (of: Mode) => [{ kind: 'tones', mode: of, tone }, name] as const;
    const ground = (of: Mode) =>
      groundColors(styleOf(of, tileAt(tone), '::before'), toRgba(styleOf(of, '[data-page]').backgroundColor))[0]!;
    return h(
      'fieldset',
      { class: 'maker-colors' },
      h('legend', {}, `Tone ${tone}`),
      colorRow(
        `Tone ${tone}, body`,
        'Body',
        'background',
        (of) => at(bodyToken(basePreset(past.now), tone))(of),
        (of) => toHex(ground(of)),
      ),
      colorRow(`Tone ${tone}, text`, 'Text', 'color', at('--tk-ink'), (of) => hex(styleOf(of, tileAt(tone)).color)),
      colorRow(`Tone ${tone}, muted text`, 'Muted', 'color', at('--tk-mu'), (of) =>
        hex(styleOf(of, `${tileAt(tone)} .mu`).color),
      ),
    );
  };

  const group = (title: string, open: boolean, ...children: (Node | string)[]) =>
    h(
      'details',
      { class: 'maker-group', open },
      h('summary', {}, title),
      h('div', { class: 'maker-body' }, ...children),
    );

  const baseSelect = h(
    'select',
    { class: 'doc-input' },
    ...Object.values(presets).map((x) => h('option', { value: x.name }, x.label ?? x.name)),
  );
  const setBase = (base: string) => put({ ...past.now, base });
  baseSelect.addEventListener('change', () => setBase(baseSelect.value));
  syncs.push(() => (baseSelect.value = past.now.base));

  const undo = h('button', { type: 'button', class: 'doc-btn', title: 'Ctrl+Z' }, 'Undo');
  const redo = h('button', { type: 'button', class: 'doc-btn', title: 'Ctrl+Shift+Z' }, 'Redo');
  const reset = h('button', { type: 'button', class: 'doc-btn' }, 'Reset changes');
  const share = h('button', { type: 'button', class: 'doc-btn' }, 'Copy link');
  const message = h('p', { class: 'maker-message doc-soft', role: 'status' });
  const travelBack = (step: () => void) => {
    step();
    later();
  };
  undo.addEventListener('click', () => travelBack(past.undo));
  redo.addEventListener('click', () => travelBack(past.redo));
  reset.addEventListener('click', () => put(design(past.now.base)));
  share.addEventListener('click', async () => {
    message.textContent = (await copy(options.link(encode(past.now)))) ? 'Link copied.' : 'Could not copy the link.';
  });
  syncs.push(() => {
    undo.disabled = !past.canUndo;
    redo.disabled = !past.canRedo;
    reset.disabled = countChanges(past.now) === 0;
  });

  const modes = choice('Version', MODES, mode, (next) => setMode(next));
  const setMode = (next: Mode) => {
    mode = next;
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

  const warnings = h('div', { class: 'maker-warnings doc-note', role: 'status' });
  const showWarnings = () => {
    const all = (['light', 'dark'] as const).flatMap((of) => {
      const ground = styleOf(of, '[data-page]').backgroundColor;
      return [...probes[of].querySelectorAll('[data-tile]')].flatMap((el) => readTile(el, of, ground));
    });
    const bad = all.filter((r) => !passes(r.range));
    const line = (r: Reading) =>
      `${r.mode === 'dark' ? 'Dark' : 'Light'}, tone ${r.tone}${r.guest ? ', guest' : ''}, ${PARTS[r.part]}: ${text(r.range)}, ${verdict(r.range)}`;
    const next = bad.map(line).join('\n');
    if (warnings.dataset['now'] === next && warnings.childNodes.length) return;
    warnings.dataset['now'] = next;
    warnings.replaceChildren(
      ...(bad.length
        ? [
            h('strong', { class: 'doc-bad' }, `Contrast below ${AA}: ${bad.length}`),
            h('ul', {}, ...bad.map((r) => h('li', {}, line(r)))),
          ]
        : [h('span', { class: 'doc-good' }, `Text contrast is at least ${AA} in both versions.`)]),
    );
  };

  const block = codeBlock('', 'Theme code');
  const outputs = choice<Output>(
    'Format',
    [
      ['css', 'CSS'],
      ['ts', 'extendTheme'],
      ['json', 'JSON'],
    ],
    output,
    (next) => {
      output = next;
      showOutput();
    },
  );
  const nameField = h('input', { type: 'text', class: 'doc-input', value: themeName, spellcheck: 'false' });
  const nameRow = h('label', { class: 'doc-field', style: 'max-width:260px' }, 'Theme name', nameField);
  const nameError = h('p', { class: 'doc-bad', role: 'alert' });
  const outputHint = h('p', { class: 'doc-soft' });
  nameField.addEventListener('input', () => {
    const good = isThemeName(nameField.value);
    nameField.setAttribute('aria-invalid', String(!good));
    nameError.textContent = good ? '' : 'Latin letters, digits, “-” or “_”. The name cannot match a preset name.';
    if (!good) return;
    themeName = nameField.value;
    showOutput();
  });
  const showOutput = () => {
    const state = past.now;
    nameRow.hidden = output === 'css';
    if (output === 'css') {
      outputHint.textContent = `Load this code after base.css and ${state.base}.css. It changes the preset in place. If the preset has a separate value for the dark version, the code repeats it; otherwise the light value would override the dark one.`;
      block.set(cssDiff(state) || '/* No changes yet */');
    }
    if (output === 'ts') {
      outputHint.textContent = 'The code creates a new theme based on the preset and returns its CSS.';
      block.set(tsDiff(state, themeName));
    }
    if (output === 'json') {
      outputHint.textContent = 'The second argument of extendTheme. Contains only the differences from the preset.';
      block.set(jsonDiff(state, themeName));
    }
  };

  const area = h('textarea', {
    class: 'doc-input',
    'aria-label': 'CSS variables',
    spellcheck: 'false',
    placeholder: '--tk-gap: 14px;\n--tk-ground: #e8ecea;',
  });
  const take = h('button', { type: 'button', class: 'doc-btn' }, 'Apply');
  const pasted = h('p', { class: 'maker-message', role: 'status' });
  take.addEventListener('click', () => {
    const result = paste(past.now, area.value);
    put(result.state);
    pasted.textContent = `Variables read: ${result.taken}.${result.skipped.length ? ` Skipped: ${result.skipped.join(', ')}.` : ''}`;
  });

  const nativeError = h('p', { class: 'doc-bad', role: 'status' });
  const checkNative = () => {
    try {
      const theme = build(past.now);
      resolveTheme(theme, 'light');
      resolveTheme(theme, 'dark');
      nativeError.textContent = '';
    } catch (error) {
      nativeError.textContent = `CSS will work, but the JSON for native will not build: ${(error as Error).message}`;
    }
  };

  const tell = () => {
    const now = encode(past.now);
    if (now === told) return;
    told = now;
    pending.push(now);
    options.onState(now);
  };

  const sync = () => {
    frame = 0;
    const theme = extendTheme(build(past.now), { name: NAME });
    const css = themeToCss(theme);
    if (style.textContent !== css) {
      style.textContent = css;
      demo.demo.wall.refresh();
    }
    demo.demo.setTheme(NAME, basePreset(past.now).label ?? past.now.base);
    for (const run of syncs) run();
    showWarnings();
    showOutput();
    checkNative();
    clearTimeout(timer);
    timer = setTimeout(tell, 300);
  };
  const later = () => {
    frame ||= requestAnimationFrame(sync);
  };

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
        group(
          'Shape',
          true,
          ...SHAPE_SLIDERS.slice(0, 4).map((f) => slider(f)),
          ...SHAPE_CHOICES.slice(0, 1).map(select),
          ...joint(),
          ...SHAPE_CHOICES.slice(1).map(select),
          slider(SHAPE_SLIDERS[4]!),
        ),
        group('Motion', false, ...MOTION_SLIDERS.map((f) => slider(f)), select(TRAVEL)),
        group('Type', false, ...TYPE_SLIDERS.map((f) => slider(f))),
        group(
          'Colors',
          true,
          h(
            'div',
            { class: 'maker-color maker-colors-head', 'aria-hidden': 'true' },
            h('span'),
            h('span', {}, 'Light'),
            h('span', {}, 'Dark'),
          ),
          pageRow('Page', '--tk-ground', (of) => hex(styleOf(of, '[data-page]').backgroundColor)),
          pageRow('Text', '--tk-ink0', (of) => hex(styleOf(of, '[data-page]').color)),
          pageRow('Accent', '--tk-hot', (of) => hex(styleOf(of, '[data-hot]').color)),
          ...TONES.map(toneRows),
          p(
            'An empty field restores the preset value. A field takes any CSS color, and a body also takes a gradient.',
            'doc-soft',
          ),
        ),
        group(
          'Paste CSS',
          false,
          p(
            'Paste variables or whole rules. Selectors with `data-mode`, `data-tone` and `data-slot` go to the matching layer.',
          ),
          area,
          h('div', {}, take),
          pasted,
        ),
      ),
      h(
        'div',
        {},
        h('div', { class: 'doc-bar', style: 'margin-top:0' }, modes.element, widths.element, shuffle),
        view,
        h('h2', { style: 'margin-top:28px' }, 'Contrast'),
        warnings,
        h('h2', { style: 'margin-top:28px' }, 'Code'),
        h('div', { class: 'doc-bar', style: 'margin-top:0' }, outputs.element, nameRow),
        nameError,
        outputHint,
        block.element,
        nativeError,
      ),
    ),
    probes.light,
    probes.dark,
  );
  element.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.code !== 'KeyZ') return;
    if ((event.target as Element).matches('textarea,input[type="text"],input[type="number"]')) return;
    event.preventDefault();
    travelBack(event.shiftKey ? past.redo : past.undo);
  });
  track(element, () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    demo.demo.destroy();
    style.remove();
  });
  style.textContent = themeToCss(extendTheme(build(past.now), { name: NAME }));
  later();

  return {
    element,
    load(state) {
      const at = pending.indexOf(state);
      if (at >= 0) {
        pending = pending.slice(at + 1);
        return;
      }
      if (state === told) return;
      told = state;
      pending = [];
      past.put(decode(state));
      later();
    },
  };
}
