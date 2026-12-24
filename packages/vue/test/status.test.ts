import { h } from 'vue';
import type { Component } from 'vue';
import { expect, test } from 'vitest';
import { Badge, Button, Dot, Progress, Ring, Stat } from '../src/index';
import { render } from './harness';

const tag = async (component: Component, props: Record<string, unknown>, tk: string) =>
  (await render(component, props)).body.match(new RegExp(`<[^>]*data-(?:tk|part)="${tk}"[^>]*>`))![0];

test('a kind reaches the markup and replaces the tone', async () => {
  expect(await tag(Button, { kind: 'error' }, 'button')).toContain('data-kind="error"');
  expect(await tag(Button, {}, 'button')).not.toContain('data-kind');
  expect(await tag(Button, { kind: 'done', tone: 'a' }, 'button')).not.toContain('data-tone');
  expect(await tag(Button, { tone: 'a' }, 'button')).toContain('data-tone="a"');
  expect(await tag(Badge, { kind: 'error', tone: 'a' }, 'badge')).not.toContain('data-tone');
  expect(await tag(Badge, { kind: 'info', tone: 'a' }, 'badge')).toContain('data-tone="a"');
  expect(await tag(Dot, { kind: 'warning', label: 'Slow' }, 'dot')).toContain('data-kind="warning"');
  expect(await tag(Progress, { kind: 'error', value: 90, label: 'Storage' }, 'progress')).toContain(
    'data-kind="error"',
  );
  expect(await tag(Ring, { kind: 'done', value: 90, label: 'Backup' }, 'ring')).toContain('data-kind="done"');
});

test('a button prints its states, its type and another element', async () => {
  const plain = await tag(Button, {}, 'button');
  expect(plain).toContain('type="button"');
  expect(plain).not.toMatch(/aria-pressed|aria-busy|disabled/);
  expect(await tag(Button, { pressed: false }, 'button')).toContain('aria-pressed="false"');
  expect(await tag(Button, { busy: true }, 'button')).toContain('aria-busy="true"');
  expect(await tag(Button, { type: 'submit', disabled: true }, 'button')).toMatch(
    /^<button(?=[^>]*type="submit")(?=[^>]* disabled)/,
  );
  const link = await tag(Button, { as: 'a', href: '#there', class: 'mine' }, 'button');
  expect(link).toMatch(/^<a(?=[^>]*href="#there")(?=[^>]*class="mine")/);
  expect(link).not.toContain('type=');
});

test('a score badge has a kind and no mark', async () => {
  const { body } = await render(() => h(Badge, { kind: 'done', dot: false }, () => '87'));
  expect(body).toContain('data-kind="done"');
  expect(body).toContain('87');
  expect(body).not.toContain('data-part="mark"');
});

test('a trend leaves the color to the styles unless a kind is given', async () => {
  const stat = { caption: 'Expenses', value: '120', delta: '12%', trend: 'up' };
  expect(await tag(Stat, stat, 'delta')).not.toContain('data-kind');
  const rising = await tag(Stat, { ...stat, kind: 'error' }, 'delta');
  expect(rising).toContain('data-trend="up"');
  expect(rising).toContain('data-kind="error"');
  expect(await tag(Stat, { ...stat, kind: 'info' }, 'delta')).toContain('data-kind="info"');
});
