import type { ThemePlace } from '@tiles-kit/themes';
import { choice, h, uid } from '../../ui/index.ts';
import type { Session } from '../session.ts';
import { change, current, isChanged } from '../state.ts';
import type { ChoiceField, DesignField, JointField, SliderField } from './list.ts';

export interface Bench {
  readonly session: Session;
  onSync(run: () => void): void;
}

const ROOT: ThemePlace = { kind: 'root', mode: 'light' };

function backButton({ session, onSync }: Bench, label: string, name: string): HTMLElement {
  const button = h(
    'button',
    { type: 'button', class: 'maker-back', 'aria-label': `Restore: ${label}`, title: 'Restore the preset value' },
    '↺',
  );
  button.addEventListener('click', () => session.put(change(session.now, ROOT, name, undefined)));
  onSync(() => button.toggleAttribute('data-off', !isChanged(session.now, ROOT, name)));
  return button;
}

function slider(bench: Bench, field: SliderField | JointField): HTMLElement {
  const { session, onSync } = bench;
  const id = uid('maker');
  const range = { min: field.min, max: field.max, step: field.step };
  const bar = h('input', { type: 'range', id, ...range });
  const box = h('input', { type: 'number', ...range, 'aria-label': `${field.label}, number` });
  const pick = (raw: string, group?: string) => {
    const n = Number(raw);
    if (raw === '' || !Number.isFinite(n)) return;
    const same = parseFloat(session.original(ROOT, field.token) ?? '') === n;
    session.set(ROOT, field.token, same ? undefined : `${n}${field.unit}`, group);
  };
  bar.addEventListener('input', () => pick(bar.value, field.token));
  bar.addEventListener('change', () => session.closeGroup());
  box.addEventListener('change', () => pick(String(Math.min(field.max, Math.max(field.min, Number(box.value))))));
  onSync(() => {
    const n = parseFloat(current(session.now, ROOT, field.token) ?? '');
    const shown = Number.isFinite(n) ? String(n) : '';
    if (document.activeElement !== bar || bar.value !== shown) bar.value = shown;
    if (document.activeElement !== box) box.value = shown;
  });
  return h(
    'div',
    { class: 'maker-row' },
    h('label', { for: id }, `${field.label}${field.unit ? `, ${field.unit}` : ''}`),
    box,
    backButton(bench, field.label, field.token),
    bar,
  );
}

function select(bench: Bench, field: ChoiceField): HTMLElement {
  const { session, onSync } = bench;
  const now = () => current(session.now, ROOT, field.token) ?? '';
  const made = choice(field.label, field.options, now(), (value) => session.set(ROOT, field.token, value));
  onSync(() => made.set(now()));
  return h('div', { class: 'maker-choice' }, made.element, backButton(bench, field.label, field.token));
}

function joint(bench: Bench, field: JointField): HTMLElement[] {
  const { session, onSync } = bench;
  const kind = () => {
    const now = current(session.now, ROOT, field.token) ?? 'equal';
    return now === 'equal' || now === 'gap' ? now : 'px';
  };
  const px = slider(bench, field);
  const made = choice(
    'Seam',
    [
      ['equal', 'Like the corner'],
      ['gap', 'Like the gap'],
      ['px', 'Number'],
    ],
    kind(),
    (value) => session.set(ROOT, field.token, value === 'px' ? '16px' : value),
  );
  onSync(() => {
    made.set(kind());
    px.hidden = kind() !== 'px';
  });
  return [h('div', { class: 'maker-choice' }, made.element, backButton(bench, 'Seam', field.token)), px];
}

export const controls = (bench: Bench, fields: readonly DesignField[]): HTMLElement[] =>
  fields.flatMap((field) => {
    if (field.kind === 'slider') return [slider(bench, field)];
    return field.kind === 'choice' ? [select(bench, field)] : joint(bench, field);
  });
