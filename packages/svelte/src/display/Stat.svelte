<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { NotificationKind, Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    caption: Content;
    value: Content;
    delta?: Content | null | undefined;
    trend?: 'up' | 'down' | undefined;
    kind?: NotificationKind | undefined;
    trendLabel?: string | undefined;
    icon?: Content | null | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { caption, value, delta, trend, kind, trendLabel, icon, scale, ...rest }: StatProps = $props();
  const word = $derived(trendLabel ?? (trend === 'down' ? 'Down' : 'Up'));
</script>

<div {...merge(rest, { 'data-tk': 'stat', 'data-scale': scale })}>
  <span data-part="caption"><Show content={caption} /></span><span data-part="value">
    <Show content={value} />
  </span>{#if delta != null}<span data-part="delta" data-trend={trend} data-kind={kind}>
      {#if trend}<span data-part="word">{`${word} `}</span>{/if}<span><Show content={delta} /></span>
    </span>{/if}{#if icon != null}<span data-part="icon"><Show content={icon} /></span>{/if}
</div>
