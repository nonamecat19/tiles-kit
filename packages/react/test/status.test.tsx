import type { ReactElement } from 'react';
import { expect, expectTypeOf, test } from 'vitest';
import { Badge, Button, Dot, Progress, Ring, Stat } from '../src/index';
import type { BadgeProps, ButtonProps, ProgressProps, RingProps, StatProps, StatusKind } from '../src/index';
import { render } from './harness';

const tag = (element: ReactElement, tk: string) =>
  render(element).body.match(new RegExp(`<[^>]*data-(?:tk|part)="${tk}"[^>]*>`))![0];

test('types know the kinds', () => {
  expectTypeOf<StatusKind>().toEqualTypeOf<'done' | 'warning' | 'error'>();
  expectTypeOf<ButtonProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
  expectTypeOf<ProgressProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
  expectTypeOf<RingProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
  expectTypeOf<BadgeProps['kind']>().toEqualTypeOf<StatusKind | 'info' | undefined>();
  expectTypeOf<StatProps['kind']>().toEqualTypeOf<StatusKind | 'info' | undefined>();
});

test('a kind reaches the markup and replaces the tone', () => {
  expect(tag(<Button kind="error">Delete</Button>, 'button')).toContain('data-kind="error"');
  expect(tag(<Button>Add</Button>, 'button')).not.toContain('data-kind');
  expect(tag(<Button kind="done" tone="a" />, 'button')).not.toContain('data-tone');
  expect(tag(<Button tone="a" />, 'button')).toContain('data-tone="a"');
  expect(tag(<Badge kind="error" tone="a" />, 'badge')).not.toContain('data-tone');
  expect(tag(<Badge kind="info" tone="a" />, 'badge')).toContain('data-tone="a"');
  expect(tag(<Dot kind="warning" label="Slow" />, 'dot')).toContain('data-kind="warning"');
  expect(tag(<Progress kind="error" value={90} label="Storage" />, 'progress')).toContain('data-kind="error"');
  expect(tag(<Ring kind="done" value={90} label="Backup" />, 'ring')).toContain('data-kind="done"');
});

test('a score badge has a kind and no mark', () => {
  const { body: html } = render(
    <Badge kind="done" dot={false}>
      87
    </Badge>,
  );
  expect(html).toContain('data-kind="done"');
  expect(html).toContain('>87</span>');
  expect(html).not.toContain('data-part="mark"');
});

test('a trend leaves the color to the styles unless a kind is given', () => {
  const stat = { caption: 'Expenses', value: '120', delta: '12%', trend: 'up' } as const;
  expect(tag(<Stat {...stat} />, 'delta')).not.toContain('data-kind');
  const rising = tag(<Stat {...stat} kind="error" />, 'delta');
  expect(rising).toContain('data-trend="up"');
  expect(rising).toContain('data-kind="error"');
  expect(tag(<Stat {...stat} kind="info" />, 'delta')).toContain('data-kind="info"');
});
