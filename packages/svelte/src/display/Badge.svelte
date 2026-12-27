<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { NotificationKind, Scale, Tone } from '@tiles-kit/components';

  export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    kind?: NotificationKind | undefined;
    dot?: boolean | undefined;
    look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
    tone?: Tone | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';

  let { kind, dot, look, tone, scale, children, ...rest }: BadgeProps = $props();
</script>

<span
  {...merge(rest, {
    'data-tk': 'badge',
    'data-kind': kind,
    'data-look': look,
    'data-tone': kind && kind !== 'info' ? undefined : tone,
    'data-scale': scale,
  })}
>
  {#if dot ?? kind !== undefined}<span data-part="mark" aria-hidden="true"></span>{/if}{@render children?.()}
</span>
