<script lang="ts">
  import { Field, Slider, Switch, Tile, Wall } from '@tiles-kit/svelte';
  import type { Sizes } from '@tiles-kit/svelte';

  const TILES = {
    clock: { size: { w: 3, h: 2 }, tone: 'a', text: '14:05' },
    mail: { size: { w: 2, h: 1 }, tone: 'b', text: '7 messages' },
    map: { size: { w: 1, h: 1 }, tone: 'c', text: 'Map' },
    tasks: { size: { w: 2, h: 1 }, tone: 'd', text: '4 tasks' },
  } as const;

  type Id = keyof typeof TILES;

  let order = $state(Object.keys(TILES) as Id[]);
  let sizes = $state<Sizes>({});
  let editing = $state(true);
  let gap = $state(12);
</script>

<Switch bind:checked={editing}>Editing</Switch>
<Field label="Gap">
  <Slider bind:value={gap} max={32} format={(value) => `${value} px`} />
</Field>
<Wall bind:order bind:sizes cols={6} {gap} {editing}>
  {#snippet children(id)}
    <Tile {id} size={TILES[id].size} tone={TILES[id].tone}>{TILES[id].text}</Tile>
  {/snippet}
</Wall>
<p>Order: {order.join(', ')}</p>
