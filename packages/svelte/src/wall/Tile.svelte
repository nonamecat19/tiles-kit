<script lang="ts" module>
  import type { HTMLAttributes, MouseEventHandler } from 'svelte/elements';
  import type { TileLook } from '@tiles-kit/binding';

  export interface TileProps extends Omit<HTMLAttributes<HTMLDivElement>, keyof TileLook>, TileLook {
    tileSlot?: string | undefined;
    onPress?: MouseEventHandler<HTMLButtonElement> | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { snapshot, tileMarks, tileOptions } from '@tiles-kit/binding';
  import type { TileOptions } from '@tiles-kit/core';
  import { merge } from '../binding/attributes.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { findWall } from './hold.js';

  let {
    id,
    size,
    sizePlain,
    tone,
    cut,
    tileSlot,
    slot = tileSlot,
    area,
    material,
    label,
    onPress,
    'aria-label': name,
    style,
    children,
    ...rest
  }: TileProps = $props();

  let node = $state.raw<HTMLDivElement>();
  const wall = findWall();
  const look = $derived({ id, size, sizePlain, tone, cut, slot, area, material, label });
  const options = $derived(JSON.stringify(tileOptions(look)));

  const first = untrack(() => style);
  followStyle(
    () => node,
    () => style,
  );

  $effect(() => {
    void options;
    const own = id;
    return untrack(() => wall?.registry.add(own, snapshot(tileOptions(look)) as TileOptions));
  });
  $effect(() =>
    untrack(() => {
      const tile = node!;
      const release = wall?.hold.add(tile);
      return () => {
        release?.();
        tile.remove();
      };
    }),
  );
</script>

<div bind:this={node} style={first} {...merge(rest, { 'aria-label': onPress ? undefined : name }, tileMarks(look))}>
  {#if onPress}
    <button data-in="" data-bare="" type="button" aria-label={name} onclick={onPress}>{@render children?.()}</button>
  {:else}
    <div data-in="">{@render children?.()}</div>
  {/if}
</div>
