import {
  defineComponent,
  h,
  inject,
  mergeProps,
  onBeforeUpdate,
  onUnmounted,
  shallowRef,
  ssrContextKey,
  toRaw,
  watch,
} from 'vue';
import type { HTMLAttributes, VNode } from 'vue';
import { compileTheme } from '@tiles-kit/themes';
import type { ThemeDefinition } from '@tiles-kit/themes';
import { applyTheme } from '@tiles-kit/themes/dom';
import type { AppliedTheme } from '@tiles-kit/themes/dom';
import type { Part, Props, Slot } from './binding/part';
import { flag, needed, text } from './binding/props';
import { useServerNode } from './binding/server';

const theme = {
  theme: needed<ThemeDefinition>(Object),
  mode: text<'light' | 'dark'>(),
  page: flag,
  nonce: text<string>(),
};

export type ThemeProps = Props<typeof theme, HTMLAttributes>;
export interface ThemeSlots {
  default?: Slot;
}

const MARK = 'data-tk-style';
const sent = new WeakMap<object, Set<string>>();

function firstTime(context: object, id: string): boolean {
  const known = sent.get(context) ?? new Set();
  sent.set(context, known);
  return known.size < known.add(id).size;
}

function takeStyles(el: Element): void {
  const root = el.getRootNode();
  const place = root instanceof ShadowRoot ? root : el.ownerDocument.head;
  place.append(...el.querySelectorAll(`:scope>style[${MARK}]`));
}

export const Theme = defineComponent({
  name: 'TkTheme',
  inheritAttrs: false,
  props: theme,
  setup(props, { attrs, slots }) {
    const definition = () => toRaw(props.theme);
    const request = inject<object | null>(ssrContextKey, null);
    const node = shallowRef<HTMLElement | null>(null);
    let applied: AppliedTheme | null = null;
    const options = () => ({ theme: definition(), mode: props.mode, page: props.page });

    useServerNode(takeStyles);
    watch(
      node,
      (el) => {
        if (el) applied = applyTheme(el, options());
      },
      { flush: 'sync' },
    );
    onBeforeUpdate(() => void applied?.set(options()));
    onUnmounted(() => applied?.destroy());

    const styles = (context: object): VNode[] =>
      compileTheme(definition())
        .styles.filter(({ id }) => firstTime(context, id))
        .map(({ id, css }) => h('style', { [MARK]: id, nonce: props.nonce, innerHTML: css }));

    return () =>
      h(
        'div',
        mergeProps(attrs, {
          'data-theme': compileTheme(definition()).scope,
          'data-mode': props.mode ?? 'light',
          'data-page': props.page ? '' : undefined,
          ref: node,
        }),
        [...(request ? styles(request) : []), slots['default']?.()],
      );
  },
}) as unknown as Part<ThemeProps, ThemeSlots>;
