<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Content } from '../binding/content.js';

  export interface MenuGroupProps extends HTMLAttributes<HTMLDivElement> {
    label: Content;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { label, children, ...rest }: MenuGroupProps = $props();

  const uid = $props.id();
</script>

<div {...merge({ role: 'group', 'aria-labelledby': uid }, rest)}>
  <span data-part="label" id={uid}><Show content={label} /></span>{@render children?.()}
</div>
