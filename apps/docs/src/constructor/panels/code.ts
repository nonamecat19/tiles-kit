import { checkTheme } from '@tiles-kit/themes';
import type { ThemeProblem } from '@tiles-kit/themes';
import { whereOf } from '../../reference/index.ts';
import { choice, codeBlock, h } from '../../ui/index.ts';
import type { Bench } from '../fields/controls.ts';
import { cssDiff, isFreeName, jsonDiff, tsDiff } from '../output.ts';
import { build } from '../state.ts';

type Output = 'ts' | 'json' | 'css';

const line = ({ mode, place, path, message }: ThemeProblem): string =>
  `${mode === 'dark' ? 'Dark' : 'Light'}, ${whereOf(place)}: ${path} ${message}`;

export function codePanel({ session, onSync }: Bench): HTMLElement[] {
  let output: Output = 'ts';
  let themeName = 'my-theme';
  const block = codeBlock({ label: 'Theme code', look: 'doc' });
  const outputs = choice<Output>(
    'Format',
    [
      ['ts', 'Theme object'],
      ['json', 'JSON'],
      ['css', 'CSS'],
    ],
    output,
    (next) => {
      output = next;
      show();
    },
  );
  const nameField = h('input', { type: 'text', class: 'doc-input', value: themeName, spellcheck: 'false' });
  const nameRow = h('label', { class: 'doc-field', style: 'max-width:260px' }, 'Theme name', nameField);
  const nameError = h('p', { class: 'doc-bad', role: 'alert' });
  const hint = h('p', { class: 'doc-soft' });
  const native = h('div', { role: 'status' });
  nameField.addEventListener('input', () => {
    const good = isFreeName(nameField.value);
    nameField.setAttribute('aria-invalid', String(!good));
    nameError.textContent = good ? '' : 'Latin letters, digits, “-” or “_”. The name cannot match a preset name.';
    if (!good) return;
    themeName = nameField.value;
    show();
  });
  const show = () => {
    const state = session.now;
    nameRow.hidden = output === 'css';
    if (output === 'ts') {
      hint.textContent =
        'A new theme based on the preset. Pass it to Theme from tiles-kit/react or to applyTheme from tiles-kit/themes/dom. Values without a field of their own, such as pasted gradients, are in vars.';
      block.set(tsDiff(state, themeName));
    }
    if (output === 'json') {
      hint.textContent = 'The second argument of extendTheme. Contains only the differences from the preset.';
      block.set(jsonDiff(state, themeName));
    }
    if (output === 'css') {
      hint.textContent = `Load this code after ${state.base}.css. It changes the preset in place. If the preset has a separate value for the dark version, the code repeats it; otherwise the light value would override the dark one.`;
      block.set(cssDiff(state) || '/* No changes yet */');
    }
  };
  const showNative = () => {
    const found = checkTheme(build(session.now)).map(line);
    const next = found.join('\n');
    if (native.dataset['now'] === next) return;
    native.dataset['now'] = next;
    native.replaceChildren(
      ...(found.length
        ? [
            h('p', { class: 'doc-bad' }, 'Browsers will show this theme. Native cannot read these values:'),
            h('ul', {}, ...found.map((text) => h('li', {}, text))),
          ]
        : []),
    );
  };
  onSync(() => {
    show();
    showNative();
  });
  return [
    h('div', { class: 'doc-bar', style: 'margin-top:0' }, outputs.element, nameRow),
    nameError,
    hint,
    block.element,
    native,
  ];
}
