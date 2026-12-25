<script lang="ts">
  import type { MenuCheckProps } from './item.js';
  import Item from './Item.svelte';

  let { checked = $bindable(false), onCheckedChange, onclick, ...rest }: MenuCheckProps = $props();

  const click = (event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) => {
    onclick?.(event);
    if (event.defaultPrevented) return;
    const next = !checked;
    checked = next;
    onCheckedChange?.(next);
  };
</script>

<Item {...rest} role="menuitemcheckbox" aria-checked={checked} onclick={click} />
