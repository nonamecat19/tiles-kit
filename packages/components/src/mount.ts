import { CONTROL, field } from './controls/field';
import type { FieldOptions } from './controls/field';
import { file } from './controls/file';
import type { FileOptions } from './controls/file';
import { range } from './controls/range';
import type { RangeOptions } from './controls/range';
import { search } from './controls/search';
import type { SearchOptions } from './controls/search';
import { slider } from './controls/slider';
import type { SliderOptions } from './controls/slider';
import { stepper } from './controls/stepper';
import type { StepperOptions } from './controls/stepper';
import { tags } from './controls/tags';
import type { TagsOptions } from './controls/tags';
import { textarea } from './controls/textarea';
import type { TextareaOptions } from './controls/textarea';
import { bars } from './data/bars';
import type { BarsOptions } from './data/bars';
import { donut } from './data/donut';
import type { DonutOptions } from './data/donut';
import { progress } from './data/progress';
import type { ProgressOptions } from './data/progress';
import { tabs } from './data/tabs';
import type { TabsOptions } from './data/tabs';
import { dialog } from './overlays/dialog/dialog';
import type { DialogOptions } from './overlays/dialog/dialog';
import { menu } from './overlays/menu';
import type { MenuOptions } from './overlays/menu';
import { popover } from './overlays/popover';
import type { PopoverOptions } from './overlays/popover';
import { tooltip } from './overlays/tooltip';
import type { TooltipOptions } from './overlays/tooltip';
import { isElement, ownedBy, resolveTarget } from './shared/widget';

export type MountOption<E extends Element, O> = O | false | ((element: E) => O | false);

export interface MountOptions {
  field?: MountOption<HTMLElement, FieldOptions> | undefined;
  textarea?: MountOption<HTMLTextAreaElement, TextareaOptions> | undefined;
  slider?: MountOption<HTMLInputElement, SliderOptions> | undefined;
  range?: MountOption<HTMLElement, RangeOptions> | undefined;
  stepper?: MountOption<HTMLElement, StepperOptions> | undefined;
  tags?: MountOption<HTMLElement, TagsOptions> | undefined;
  search?: MountOption<HTMLElement, SearchOptions> | undefined;
  file?: MountOption<HTMLInputElement, FileOptions> | undefined;
  tabs?: MountOption<HTMLElement, TabsOptions> | undefined;
  tooltip?: MountOption<HTMLElement, TooltipOptions> | undefined;
  menu?: MountOption<HTMLElement, MenuOptions> | undefined;
  popover?: MountOption<HTMLElement, PopoverOptions> | undefined;
  progress?: MountOption<HTMLElement, ProgressOptions> | undefined;
  bars?: MountOption<HTMLElement, BarsOptions> | undefined;
  donut?: MountOption<HTMLElement, DonutOptions> | undefined;
  dialog?: MountOption<HTMLDialogElement, DialogOptions> | undefined;
}

export interface Mounted {
  destroy(): void;
}

const isContainer = (root: unknown): root is Document | DocumentFragment =>
  typeof root === 'object' && root !== null && [9, 11].includes((root as Node).nodeType);

export function mount(
  root: Document | DocumentFragment | HTMLElement | string = document,
  options: MountOptions = {},
): Mounted {
  const place = isContainer(root) ? root : resolveTarget('mount', root);
  const made: { destroy(): void }[] = [];
  const destroy = () => {
    for (const one of made.splice(0).reverse()) one.destroy();
  };
  const each = <E extends HTMLElement, O extends object>(
    make: (el: E, options?: O) => { destroy(): void },
    name: keyof MountOptions,
    selector: string,
    option: MountOption<E, O> | undefined,
  ) => {
    if (option === false) return;
    const found = [...place.querySelectorAll<E>(selector)];
    if (isElement(place) && place.matches(selector)) found.unshift(place as E);
    for (const el of found) {
      if (ownedBy(name, el)) continue;
      const own = typeof option === 'function' ? (option as (el: E) => O | false)(el) : option;
      if (own !== false) made.push(make(el, own));
    }
  };

  try {
    each(field, 'field', `[data-tk="field"]:has(${CONTROL})`, options.field);
    each(textarea, 'textarea', 'textarea[data-tk="input"]', options.textarea);
    each(slider, 'slider', 'input[data-tk="slider"]:not([data-tk="range"]>input)', options.slider);
    each(range, 'range', '[data-tk="range"]', options.range);
    each(stepper, 'stepper', '[data-tk="stepper"]', options.stepper);
    each(tags, 'tags', '[data-tk="tags"]', options.tags);
    each(search, 'search', '[data-tk="search"]', options.search);
    each(file, 'file', 'input[data-tk="file"]', options.file);
    each(tabs, 'tabs', '[data-tk="tabs"]', options.tabs);
    each(tooltip, 'tooltip', '[data-tk="tooltip"]', options.tooltip);
    each(menu, 'menu', '[data-tk="menu"]', options.menu);
    each(popover, 'popover', '[data-tk="popover"]', options.popover);
    each(progress, 'progress', '[data-tk="progress"],[data-tk="ring"]', options.progress);
    each(bars, 'bars', '[data-tk="bars"]', options.bars);
    each(donut, 'donut', '[data-tk="donut"]', options.donut);
    each(dialog, 'dialog', 'dialog[data-tk="dialog"]', options.dialog);
  } catch (error) {
    destroy();
    throw error;
  }
  return { destroy };
}
