<script lang="ts">
  import type { Content } from './content.js';

  let { content }: { content: Content | null | undefined } = $props();
</script>

{#if typeof content === 'function'}{@render content()}{:else}{content}{/if}
