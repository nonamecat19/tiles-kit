<script lang="ts">
  import type { MenuItemProps } from './item.js';
  import Item from './Item.svelte';

  let props: MenuItemProps = $props();
</script>

<Item {...props} />
