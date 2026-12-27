<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { HeadingLevel } from '@tiles-kit/binding';
  import type { Content } from '../binding/content.js';

  export interface EmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    title?: Content | null | undefined;
    icon?: Content | null | undefined;
    actions?: Content | null | undefined;
    level?: HeadingLevel | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { title, icon, actions, level, children, ...rest }: EmptyProps = $props();
</script>

<div {...merge(rest)} data-tk="empty">
  <Show content={icon} />
  {#if title != null}<svelte:element this={level ? `h${level}` : 'p'} data-part="title">
      <Show content={title} />
    </svelte:element>{/if}
  {#if children}<div data-part="text">{@render children()}</div>{/if}
  {#if actions != null}<div data-part="actions"><Show content={actions} /></div>{/if}
</div>
