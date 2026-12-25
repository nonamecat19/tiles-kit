<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Content } from '../binding/content.js';

  export type DividerProps =
    | ({ vertical?: boolean | undefined; label?: undefined } & Omit<HTMLAttributes<HTMLHRElement>, 'children'>)
    | ({ vertical?: undefined; label: Content } & Omit<HTMLAttributes<HTMLDivElement>, 'children'>);
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { vertical, label, ...rest }: DividerProps = $props();
</script>

{#if label != null}
  <div {...merge(rest)} data-tk="divider"><span><Show content={label} /></span></div>
{:else}
  <hr {...merge(rest, { 'data-tk': 'divider', 'aria-orientation': vertical ? 'vertical' : undefined })} />
{/if}
