<script lang="ts">
  import { Tile, Wall } from '../../src/index';
  import type { Sizes } from '../../src/index';

  const SIZES: Sizes = {
    clock: { w: 2, h: 2 },
    mail: { w: 2, h: 1 },
    map: { w: 1, h: 1 },
    notes: { w: 1, h: 1 },
    extra: { w: 1, h: 1 },
  };
  let order = $state(['clock', 'mail', 'map', 'notes']);
  let opened = $state<string | null>(null);
  let gap = $state(12);
</script>

<section id="walls">
  <Wall cols={4} {gap} editing={opened === null} bind:opened bind:order style="width:600px">
    {#snippet children(id)}<Tile {id} size={SIZES[id]} tone="c">{id}</Tile>{/snippet}
  </Wall>
  <output id="order">{order.join()}</output>
  <output id="opened">{String(opened)}</output>
  <button onclick={() => (order = ['extra', ...order.filter((id) => id !== 'mail')])}>swap tiles</button>
  <button onclick={() => (opened = 'map')}>open map</button>
  <button onclick={() => (gap = 30)}>gap</button>
</section>
