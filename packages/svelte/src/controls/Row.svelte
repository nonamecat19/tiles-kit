<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';
  import Show from '../binding/Show.svelte';

  let {
    text,
    hint,
    scale,
    last = false,
    children,
  }: {
    text: Snippet | undefined;
    hint: Content | null | undefined;
    scale: Scale | undefined;
    last?: boolean;
    children: Snippet;
  } = $props();
</script>

{#if text}<label data-tk="choice" data-scale={scale}>
    {#if !last}{@render children()}{/if}<span>{@render text()}</span>{#if hint != null}<span data-part="hint">
        <Show content={hint} />
      </span>{/if}{#if last}{@render children()}{/if}
  </label>{:else}{@render children()}{/if}
