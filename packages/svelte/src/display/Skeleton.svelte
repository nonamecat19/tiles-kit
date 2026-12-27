<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';

  export interface SkeletonProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    shape?: 'line' | 'block' | 'circle' | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';

  let { shape = 'line', scale, ...rest }: SkeletonProps = $props();
</script>

<span {...merge({ 'aria-hidden': 'true' }, rest, { 'data-tk': 'skeleton', 'data-shape': shape, 'data-scale': scale })}
></span>
