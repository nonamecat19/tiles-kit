<script lang="ts" module>
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface SearchProps extends Omit<HTMLInputAttributes, 'children' | 'type'> {
    onClear?: (() => void) | undefined;
    clearLabel?: string | undefined;
    icon?: Content | null | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { search } from '@tiles-kit/components';
  import type { SearchOptions } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';
  import Button from './Button.svelte';
  import Glyph from './Glyph.svelte';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    onClear,
    clearLabel = 'Clear',
    icon,
    scale,
    id,
    'aria-describedby': describing,
    class: name,
    style,
    ...rest
  }: SearchProps = $props();

  let node = $state.raw<HTMLSpanElement>();
  const read = () => (value === undefined ? defaultValue : value);
  const write = (next: typeof value) => {
    value = next;
  };
  const ids = useIds(
    () => id,
    () => describing,
  );
  useWidget(
    () => node,
    (el, options: SearchOptions) => search(el, options),
    () => ({ onClear }),
  );
</script>

<span bind:this={node} data-tk="search" data-part="box" data-scale={scale} class={name} {style}>
  {#if icon === undefined}<Glyph name="search" />{:else}<Show content={icon} />{/if}<input
    bind:value={read, write}
    {...merge(rest, ids.marks, { defaultValue, 'data-tk': 'input', 'data-scale': scale })}
    type="search"
  /><Button data-part="clear" look="plain" icon aria-label={clearLabel}><Glyph name="clear" /></Button>
</span>
