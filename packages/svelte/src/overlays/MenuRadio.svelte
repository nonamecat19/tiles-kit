<script lang="ts">
  import type { MenuRadioProps } from './item.js';
  import Item from './Item.svelte';

  let { checked, ...rest }: MenuRadioProps = $props();
</script>

<Item {...rest} role="menuitemradio" aria-checked={checked} />
