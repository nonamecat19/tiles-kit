import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { tell, write } from './value';

export interface TagsWords {
  list: string;
  remove(tag: string): string;
  added(tags: string): string;
  removed(tags: string): string;
  again(tags: string): string;
}

export interface TagsOptions {
  duplicates?: boolean | undefined;
  words?: Partial<TagsWords> | undefined;
  onChange?: ((values: string[]) => void) | undefined;
}

export interface TagsChange {
  values: string[];
  from: string[];
}

export interface Tags extends Widget<HTMLElement, TagsOptions> {
  readonly control: HTMLInputElement;
  readonly values: string[];
  replace(values: readonly string[]): void;
}

export interface TagsEvents {
  'tk-tags': CustomEvent<TagsChange>;
}

declare global {
  interface HTMLElementEventMap extends TagsEvents {}
}

interface Row {
  tag: string;
  item: HTMLLIElement;
  button: HTMLButtonElement;
}

const SPEC = { name: 'tags', expected: 'an HTML element', accepts: () => true };
const BREAK = /[,\n\r\t]+/;
const WORDS: TagsWords = {
  list: 'Tags',
  remove: (tag) => `Remove ${tag}`,
  added: (tags) => `Added: ${tags}`,
  removed: (tags) => `Removed: ${tags}`,
  again: (tags) => `Already there: ${tags}`,
};
const CROSS = 'M7 7l10 10M17 7 7 17';
const SVG = 'http://www.w3.org/2000/svg';

const split = (text: string) =>
  text
    .split(BREAK)
    .map((one) => one.trim())
    .filter(Boolean);
const equal = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((one, i) => one === b[i]);
const without = (all: readonly string[], drop: readonly string[]) => {
  const rest = [...drop];
  return all.filter((one) => {
    const i = rest.indexOf(one);
    if (i >= 0) rest.splice(i, 1);
    return i < 0;
  });
};

export function tags(target: HTMLElement | string, options?: TagsOptions): Tags {
  return widget<HTMLElement, TagsOptions, Tags>(SPEC, target, options, (life) => {
    const { el, signal, attr, on, undo } = life;
    const doc = el.ownerDocument;
    const input = el.querySelector<HTMLInputElement>('input');
    if (!input) return life.fail('needs an <input> inside');

    const isRequired = input.required;
    const start = split(input.value);
    const list = doc.createElement('ul');
    const say = doc.createElement('span');
    let rows: Row[] = [];
    let asked = false;

    const word = <K extends keyof TagsWords>(key: K): TagsWords[K] => life.options.words?.[key] ?? WORDS[key];
    const values = () => rows.map(({ tag }) => tag);
    const isLocked = () => input.matches(':disabled') || input.readOnly;

    const make = (tag: string): Row => {
      const item = doc.createElement('li');
      const text = doc.createElement('span');
      const button = doc.createElement('button');
      const icon = doc.createElementNS(SVG, 'svg');
      const path = doc.createElementNS(SVG, 'path');
      item.setAttribute('data-part', 'tag');
      text.textContent = tag;
      button.type = 'button';
      button.setAttribute('data-part', 'remove');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('aria-hidden', 'true');
      path.setAttribute('d', CROSS);
      icon.append(path);
      button.append(icon);
      item.append(text, button);
      const row: Row = { tag, item, button };
      on(button, 'click', () => {
        if (!isLocked()) change(values().filter((_, i) => rows[i] !== row));
      });
      return row;
    };
    const dress = () => {
      list.setAttribute('aria-label', word('list'));
      for (const { tag, button } of rows) {
        button.setAttribute('aria-label', word('remove')(tag));
        button.hidden = isLocked();
      }
      if (isRequired) attr(input, 'required', rows.length ? null : '');
    };
    const draw = (next: readonly string[]) => {
      const before = values();
      const old = [...rows];
      const focused = old.findIndex(({ item }) => item.contains(doc.activeElement));
      const rest = [...old];
      rows = next.map((tag) => {
        const i = rest.findIndex((row) => row.tag === tag);
        return i < 0 ? make(tag) : rest.splice(i, 1)[0]!;
      });
      for (const { item } of rest) item.remove();
      rows.forEach(({ item }, i) => {
        if (list.children[i] !== item) list.insertBefore(item, list.children[i] ?? null);
      });
      list.hidden = !rows.length;
      dress();
      if (focused >= 0 && rest.includes(old[focused]!))
        (rows[Math.min(focused, rows.length - 1)]?.button ?? input).focus();
      if (!asked) return;
      asked = false;
      const added = without(next, before);
      const gone = without(before, next);
      if (added.length) say.textContent = word('added')(added.join(', '));
      else if (gone.length) say.textContent = word('removed')(gone.join(', '));
      tell(input, 'input', 'change');
    };
    const change = (next: string[]) => {
      const from = values();
      if (equal(next, from)) return;
      asked = true;
      const detail: TagsChange = { values: next, from };
      if (!el.dispatchEvent(new CustomEvent('tk-tags', { bubbles: true, cancelable: true, detail }))) return;
      draw(next);
      life.options.onChange?.([...next]);
    };
    const add = (found: string[]) => {
      const next = values();
      const again: string[] = [];
      for (const tag of found) {
        if (!life.options.duplicates && next.includes(tag)) again.push(tag);
        else next.push(tag);
      }
      change(next);
      if (again.length) say.textContent = word('again')(again.join(', '));
    };
    const commit = (text = input.value) => {
      write(input, '');
      add(split(text));
    };

    list.setAttribute('data-part', 'items');
    list.setAttribute('role', 'list');
    say.setAttribute('data-part', 'say');
    say.setAttribute('role', 'status');
    input.before(list);
    el.append(say);
    undo(() => {
      const text = values().join(', ');
      list.remove();
      say.remove();
      write(input, text);
    });
    if (isRequired) attr(input, 'aria-required', 'true');
    attr(el, 'data-live', '');
    write(input, '');
    draw(start);

    on(input, 'keydown', (e) => {
      if (e.isComposing || e.keyCode === 229 || isLocked()) return;
      if (e.key === 'Enter' && input.value.trim()) {
        e.preventDefault();
        commit();
      } else if (e.key === 'Backspace' && !e.repeat && input.value === '' && rows.length) {
        e.preventDefault();
        change(values().slice(0, -1));
      }
    });
    const cut = () => {
      const parts = input.value.split(',');
      if (parts.length < 2) return;
      const rest = parts.pop()!.trimStart();
      write(input, rest);
      add(split(parts.join(',')));
    };
    on(input, 'input', (e) => {
      if (!(e as InputEvent).isComposing) cut();
    });
    on(input, 'compositionend', cut);
    on(input, 'paste', (e) => {
      const text = e.clipboardData?.getData('text') ?? '';
      if (isLocked() || !BREAK.test(text.trim())) return;
      e.preventDefault();
      const { value, selectionStart, selectionEnd } = input;
      commit(value.slice(0, selectionStart ?? value.length) + text + value.slice(selectionEnd ?? value.length));
    });
    on(el, 'focusout', (e) => {
      if (el.contains(e.relatedTarget as Node | null) || isLocked() || !input.value) return;
      commit();
    });
    on(el, 'mousedown', (e) => {
      if (e.target === input) return;
      e.preventDefault();
      if (!(e.target as Element).closest('button')) input.focus();
    });
    on(doc, 'reset', (e) => {
      if (e.target !== input.form) return;
      setTimeout(() => {
        if (signal.aborted) return;
        write(input, '');
        change(start);
      });
    });
    on(doc, 'formdata', (e) => {
      const { name } = input;
      if (e.target !== input.form || !name || input.matches(':disabled')) return;
      const { formData } = e as FormDataEvent;
      const others = formData.getAll(name);
      const own = others.indexOf(input.value);
      if (own >= 0) others.splice(own, 1);
      formData.delete(name);
      for (const one of others) {
        if (typeof one === 'string') formData.append(name, one);
        else formData.append(name, one, one.name);
      }
      for (const tag of values()) formData.append(name, tag);
    });
    const watch = new MutationObserver(dress);
    watch.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });
    undo(() => watch.disconnect());

    return {
      own: {
        control: input,
        get values() {
          return values();
        },
        replace(next) {
          if (!signal.aborted && !equal(next, values())) draw(next);
        },
      },
      apply: dress,
    };
  });
}
