<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';

  export type KbdProps = HTMLAttributes<HTMLElement>;
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';

  let { children, ...rest }: KbdProps = $props();
</script>

<kbd {...merge(rest)} data-tk="kbd">{@render children?.()}</kbd>
