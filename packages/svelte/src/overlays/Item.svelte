<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import type { AnyItem } from './item.js';

  let { icon, note, end, danger, disabled, children, ...rest }: AnyItem = $props();
  const tag = $derived(rest['href'] === undefined ? 'button' : 'a');
</script>

<svelte:element
  this={tag}
  {...merge(
    {
      role: 'menuitem',
      tabindex: -1,
      'aria-disabled': disabled || undefined,
      type: tag === 'button' ? 'button' : undefined,
    },
    rest,
    { 'data-part': 'item', 'data-danger': danger ? '' : undefined },
  )}
>
  <Show content={icon} /><span data-part="body">
    {@render children()}{#if note != null}<span data-part="note"><Show content={note} /></span>{/if}
  </span>{#if end != null}<span data-part="end"><Show content={end} /></span>{/if}
</svelte:element>
