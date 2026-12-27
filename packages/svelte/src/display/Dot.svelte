<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { NotificationKind, Scale } from '@tiles-kit/components';

  export interface DotProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    label: string;
    kind?: NotificationKind | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';

  let { label, kind, scale, ...rest }: DotProps = $props();
</script>

<span
  {...merge({ role: 'img', 'aria-label': label }, rest, { 'data-tk': 'dot', 'data-kind': kind, 'data-scale': scale })}
></span>
