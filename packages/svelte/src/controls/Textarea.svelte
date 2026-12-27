<script lang="ts" module>
  import type { HTMLTextareaAttributes } from 'svelte/elements';
  import type { Scale, Tone } from '@tiles-kit/components';

  export interface TextareaProps extends Omit<HTMLTextareaAttributes, 'children'> {
    tone?: Tone | undefined;
    scale?: Scale | undefined;
    max?: number | undefined;
    count?: boolean | ((used: number, max: number | null) => string) | undefined;
  }
</script>

<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { textarea } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    tone,
    scale,
    max,
    count = false,
    rows,
    id,
    'aria-describedby': describing,
    style,
    ...rest
  }: TextareaProps = $props();

  let node = $state.raw<HTMLTextAreaElement>();
  const counted = $derived(Boolean(count));
  const read = () => (value === undefined ? defaultValue : value);
  const write = (next: typeof value) => {
    value = next;
  };
  const ids = useIds(
    () => id,
    () => describing,
  );
  const first = untrack(() => style);
  followStyle(
    () => node,
    () => style,
  );

  $effect(() => {
    if (defaultValue !== undefined) node!.defaultValue = String(defaultValue ?? '');
  });
  const control = useWidget(
    () => node,
    (el, options: { max?: number | undefined; text?: ((used: number, max: number | null) => string) | undefined }) =>
      textarea(el, options),
    () => ({ max, text: typeof count === 'function' ? count : undefined }),
    { rebuild: () => String(counted), track: () => void read(), synced: (made) => void made.refresh() },
  );

  $effect(() => {
    const el = node;
    const settle = () => void tick().then(() => control.widget?.refresh());
    el?.addEventListener('input', settle);
    return () => el?.removeEventListener('input', settle);
  });
</script>

<textarea
  bind:this={node}
  bind:value={read, write}
  style={first}
  {...merge(rest, ids.marks, {
    'data-tk': 'input',
    'data-tone': tone,
    'data-scale': scale,
    'data-rows': rows,
    rows,
  })}></textarea>{#if counted}<p data-part="count"></p>{/if}
