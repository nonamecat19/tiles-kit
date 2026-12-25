<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Content } from '../binding/content.js';

  export interface LoadingProps extends HTMLAttributes<HTMLDivElement> {
    label: Content;
    lines?: number | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import Skeleton from './Skeleton.svelte';

  let { label, lines = 3, children, ...rest }: LoadingProps = $props();
</script>

<div {...merge({ role: 'status', 'aria-busy': 'true' }, rest)} data-tk="loading">
  <span data-part="word">
    <Show content={label} />
  </span>{#if children}{@render children()}{:else}{#each { length: lines } as _, i (i)}<Skeleton
        style={i > 0 && i === lines - 1 ? 'width:60%' : undefined}
      />{/each}{/if}
</div>
