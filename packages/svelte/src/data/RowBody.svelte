<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Content } from '../binding/content.js';
  import Show from '../binding/Show.svelte';

  let {
    icon,
    note,
    end,
    children,
  }: {
    icon?: Content | null | undefined;
    note: Content | null | undefined;
    end: Content | null | undefined;
    children: Snippet;
  } = $props();
</script>

<Show content={icon} /><span data-part="body">
  <span data-part="name">{@render children()}</span>{#if note != null}<span data-part="note">
      <Show content={note} />
    </span>{/if}
</span>{#if end != null}<span data-part="end"><Show content={end} /></span>{/if}
