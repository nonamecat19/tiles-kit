<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface ListProps extends HTMLAttributes<HTMLUListElement> {
    look?: 'plain' | 'cards' | undefined;
    scale?: Scale | undefined;
    empty?: Content | null | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { look, scale, empty, children, ...rest }: ListProps = $props();
</script>

<ul {...merge({ role: 'list' }, rest, { 'data-tk': 'list', 'data-look': look, 'data-scale': scale })}>
  {@render children?.()}
</ul>
{#if empty != null}<p data-part="empty"><Show content={empty} /></p>{/if}
