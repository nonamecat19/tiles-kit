<script lang="ts" module>
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';
  import type { FloatApi, FloatProps } from './float.svelte.js';

  export type PopoverApi = FloatApi;

  export interface PopoverProps extends FloatProps {
    title?: Content | null | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { popover } from '@tiles-kit/components';
  import type { PopoverOptions } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import { followStyle } from '../binding/style.svelte.js';
  import { useFloat } from './float.svelte.js';

  let {
    trigger,
    open = $bindable(),
    onOpenChange,
    side,
    align,
    tone = 'c',
    title,
    scale,
    id,
    style,
    children,
    ...rest
  }: PopoverProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDivElement>();
  const own = $derived(id ?? uid);
  const float = useFloat(
    (el, options: PopoverOptions) => popover(el, options),
    {},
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

  const show = (from?: Parameters<PopoverApi['open']>[0]): void => float.open(from);
  export const close = (): void => float.close();
  export const isOpen = (): boolean => float.isOpen();
  const element = $derived(node as HTMLElement);
  export { element, show as open };
</script>

{@render trigger?.(float.trigger)}
<div
  bind:this={node}
  style={first}
  {...merge(
    { role: 'group', 'aria-labelledby': title != null && !rest['aria-label'] ? `${own}-title` : undefined },
    rest,
    { 'data-tk': 'popover', 'data-side': side, 'data-align': align, 'data-tone': tone, 'data-scale': scale },
  )}
  id={own}
  popover="auto"
>
  <div data-part="panel">
    {#if title != null}<h2 data-part="title" id={`${own}-title`}><Show content={title} /></h2>{/if}
    {@render children?.()}
  </div>
</div>
