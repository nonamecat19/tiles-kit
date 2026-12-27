<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { HeadingLevel } from '@tiles-kit/binding';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface HeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
    title: Content | null | undefined;
    note?: Content | null | undefined;
    actions?: Content | null | undefined;
    level?: HeadingLevel | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { headerScale } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { title, note, actions, level = 2, scale, ...rest }: HeaderProps = $props();
</script>

<div {...merge(rest)} data-tk="header" data-scale={scale ?? headerScale(level)}>
  <div data-part="text">
    {#if title != null}<svelte:element this={`h${level}`} data-part="title">
        <Show content={title} />
      </svelte:element>{/if}
    {#if note != null}<p data-part="note"><Show content={note} /></p>{/if}
  </div>
  {#if actions != null}<div data-part="actions"><Show content={actions} /></div>{/if}
</div>
