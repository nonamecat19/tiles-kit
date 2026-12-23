import { expect, test } from 'vitest';
import { createWidgetControl } from '../src/index';
import type { WidgetInput } from '../src/index';
import { createGate } from '../src/gate';
import { snapshot } from '../src/index';

interface Options {
  data?: number[];
  look?: string;
  onSelect?: ((n: number) => void) | undefined;
}

const setup = (first: Options) => {
  const log: string[] = [];
  const made: { options: Options }[] = [];
  const input: WidgetInput<HTMLElement, Options, { set(options: Options): void; destroy(): void }> = {
    options: first,
    create(_, options) {
      log.push('create');
      const box = { options };
      made.push(box);
      return {
        set(next) {
          log.push('set');
          box.options = next;
        },
        destroy: () => log.push('destroy'),
      };
    },
    listen: (_, signal) => signal.addEventListener('abort', () => log.push('abort')),
  };
  const control = createWidgetControl(() => input);
  const el = {} as HTMLElement;
  const take = () => log.splice(0);
  return { control, input, el, take, made };
};

test('a widget is created once, set when the options differ and destroyed after its listeners', () => {
  const { control, input, el, take } = setup({ data: [1] });
  control.sync(null);
  expect(take()).toEqual([]);
  control.sync(el);
  input.options = { data: [1] };
  control.sync(el);
  expect(take()).toEqual(['create']);
  input.options = { data: [2] };
  control.sync(el);
  expect(take()).toEqual(['set']);
  control.destroy();
  control.destroy();
  expect(take()).toEqual(['abort', 'destroy']);
  expect(control.widget).toBe(null);
  control.sync(el);
  expect(take()).toEqual(['create']);
});

test('a new handler is reached without set', () => {
  const heard: string[] = [];
  const { control, input, el, take, made } = setup({ onSelect: (n) => heard.push(`old ${n}`) });
  control.sync(el);
  input.options = { onSelect: (n) => heard.push(`new ${n}`) };
  control.sync(el);
  made[0]!.options.onSelect?.(1);
  expect(take()).toEqual(['create']);
  expect(heard).toEqual(['new 1']);
  input.options = { onSelect: undefined };
  control.sync(el);
  expect(take()).toEqual(['set']);
});

test('data changed in place is noticed only when the input is mutable', () => {
  for (const mutable of [false, true]) {
    const { control, input, el, take } = setup({ data: [1] });
    input.mutable = mutable;
    control.sync(el);
    input.options.data!.push(2);
    control.sync(el);
    expect(take()).toEqual(mutable ? ['create', 'set'] : ['create']);
  }
});

test('another key, a stale widget and another element make a new widget', () => {
  const { control, input, el, take } = setup({});
  const again = ['abort', 'destroy', 'create'];
  control.sync(el);
  take();
  input.rebuild = 'b';
  control.sync(el);
  expect(take()).toEqual(again);
  input.stale = () => true;
  control.sync(el);
  expect(take()).toEqual(again);
  input.stale = undefined;
  control.sync({} as HTMLElement);
  expect(take()).toEqual(again);
  control.sync(null);
  expect(take()).toEqual(['abort', 'destroy']);
});

test('expose runs for each widget and each new function, and is cleaned before destroy', () => {
  const { control, input, el, take } = setup({});
  const log: string[] = [];
  const expose = (name: string) => () => {
    log.push(name);
    return () => log.push(`-${name} ${take().includes('destroy')}`);
  };
  input.expose = expose('a');
  control.sync(el);
  control.sync(el);
  input.expose = expose('b');
  control.sync(el);
  control.destroy();
  expect(log).toEqual(['a', '-a false', 'b', '-b false']);
});

test('listeners do not outlive a widget that was not made', () => {
  const { control, input, el, take } = setup({});
  input.create = () => null;
  control.sync(el);
  expect(take()).toEqual(['abort']);
  input.create = () => {
    throw new Error('no');
  };
  expect(() => control.sync(el)).toThrow('no');
  expect(take()).toEqual(['abort']);
});

test('a snapshot copies plain data and survives a cycle', () => {
  const day = new Date(0);
  const item: Record<string, unknown> = { day, list: [1] };
  item['self'] = item;
  const copy = snapshot({ item }) as { item: typeof item };
  expect(copy.item).not.toBe(item);
  expect(copy.item['day']).toBe(day);
  expect(copy.item['list']).toEqual([1]);
  expect(copy.item['list']).not.toBe(item['list']);
});

test('a gate opens for new values and after a reset', () => {
  const gate = createGate();
  expect([gate.isNew(1, NaN), gate.isNew(1, NaN), gate.isNew(2, NaN)]).toEqual([true, false, true]);
  gate.reset();
  expect(gate.isNew(2, NaN)).toBe(true);
});
