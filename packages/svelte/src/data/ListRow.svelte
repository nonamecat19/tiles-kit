<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import type { ListRowProps } from './row.js';
  import RowBody from './RowBody.svelte';

  let { icon, note, end, current, children, ...rest }: ListRowProps = $props();
</script>

{#snippet inside()}<RowBody {icon} {note} {end} {children} />{/snippet}

{#if rest.href !== undefined}
  <li><a {...merge({ 'aria-current': current ? 'page' : undefined }, rest)} data-part="row">{@render inside()}</a></li>
{:else if rest.onclick}
  <li>
    <button {...merge({ type: 'button', 'aria-current': current || undefined }, rest)} data-part="row">
      {@render inside()}
    </button>
  </li>
{:else}
  <li {...merge({ 'aria-current': current || undefined }, rest)} data-part="row">{@render inside()}</li>
{/if}
