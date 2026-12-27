<script lang="ts" module>
  import type { Scale } from '@tiles-kit/components';
  import type { FloatApi, FloatProps } from './float.svelte.js';

  export type MenuApi = FloatApi;

  export interface MenuProps extends FloatProps {
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { menu } from '@tiles-kit/components';
  import type { MenuOptions } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { useFloat } from './float.svelte.js';

  let {
    trigger,
    open = $bindable(),
    onOpenChange,
    side,
    align,
    tone = 'c',
    scale,
    id,
    style,
    children,
    ...rest
  }: MenuProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDivElement>();
  const own = $derived(id ?? uid);
  const float = useFloat(
    (el, options: MenuOptions) => menu(el, options),
    { check: false },
    () => node,
    () => ({
      id: own,
      hasTrigger: trigger !== undefined,
      open,
      onOpenChange(next) {
        open = next;
        onOpenChange?.(next);
      },
    }),
  );
  const first = untrack(() => style);
  followStyle(
    () => node,
    () => style,
  );

  const show = (from?: Parameters<MenuApi['open']>[0]): void => float.open(from);
  export const close = (): void => float.close();
  export const isOpen = (): boolean => float.isOpen();
  const element = $derived(node as HTMLElement);
  export { element, show as open };
</script>

{@render trigger?.(float.trigger)}
<div
  bind:this={node}
  style={first}
  {...merge(rest, {
    'data-tk': 'menu',
    'data-side': side,
    'data-align': align,
    'data-tone': tone,
    'data-scale': scale,
  })}
  id={own}
  role="menu"
  popover="auto"
>
  <div data-part="panel">{@render children?.()}</div>
</div>
