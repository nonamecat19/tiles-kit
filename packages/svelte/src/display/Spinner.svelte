<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    label: Content;
    hideLabel?: boolean | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { label, hideLabel, scale, ...rest }: SpinnerProps = $props();
</script>

<span {...merge({ role: 'status' }, rest, { 'data-tk': 'spinner', 'data-scale': scale })}>
  <span data-part={hideLabel ? 'word' : 'label'}><Show content={label} /></span>
</span>
