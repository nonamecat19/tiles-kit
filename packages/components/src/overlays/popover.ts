import { float, keepTrigger } from './float';
import type { Float, FloatOptions } from './float';
import { nameByTitle } from './title';
import { widget } from '../shared/widget';

export interface PopoverOptions extends FloatOptions {}

export interface Popover extends Float<PopoverOptions> {}

const SPEC = { name: 'popover', expected: 'an HTML element', accepts: () => true };

export function popover(target: HTMLElement | string, options?: PopoverOptions): Popover {
  return widget<HTMLElement, PopoverOptions, Popover>(SPEC, target, options, (life) => {
    const { el, attr } = life;
    if (!el.hasAttribute('role')) attr(el, 'role', 'group');
    const own = float(life, 'center', () => nameByTitle(life));
    nameByTitle(life);
    return { own, apply: () => keepTrigger(life, own.trigger) };
  });
}
