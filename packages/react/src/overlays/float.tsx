import { cloneElement, useId } from 'react';
import type { ComponentProps, ReactElement, Ref } from 'react';
import { createFloatControl } from '@tiles-kit/binding';
import type { FloatApi } from '@tiles-kit/binding';
import type { Tone } from '@tiles-kit/components';
import { useControl, useExpose, useTurn } from '../binding/control';
import { useLatest } from '../binding/ref';

export type { FloatApi };

export interface FloatProps extends Omit<ComponentProps<'div'>, 'title' | 'popover'> {
  trigger?: ReactElement<ComponentProps<'button'>> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  side?: 'top' | 'bottom' | 'start' | 'end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  tone?: Tone | undefined;
  api?: Ref<FloatApi> | undefined;
}

export function useFloat<O extends object>(
  create: Parameters<typeof createFloatControl<O>>[0],
  options: O,
  { trigger, open, onOpenChange, api, ref, id }: FloatProps,
): [id: string, attach: (node: HTMLDivElement) => () => void, trigger: ReactElement | undefined] {
  const own = useId();
  const name = id ?? own;
  const [turn, recheck] = useTurn();
  const expose = useExpose(api);
  const latest = useLatest({ id: name, hasTrigger: trigger !== undefined, open, onOpenChange, expose });
  const [attach] = useControl(ref, () => createFloatControl(create, options, () => latest.current, recheck), turn);
  return [name, attach, trigger && cloneElement(trigger, { popoverTarget: name })];
}
