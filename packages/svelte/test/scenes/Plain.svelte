<script lang="ts">
  import { Tile, Wall } from '../../src/index';
  import Grower from './Grower.svelte';
  import { count, log, useScene } from './scene.svelte';

  const plain = useScene({ ids: ['a', 'b', 'c'] });
</script>

<Wall
  cols={3}
  gap={10}
  editing
  onOrderChange={(order) => log(`order ${order.join()}`)}
  onSizesChange={(sizes) => log(`sizes ${JSON.stringify(sizes)}`)}
  onLayout={count}
  onError={(error) => log(`${error.code} ${error.tiles.join()}`)}
  style="width:320px"
>
  {#each plain.ids as id, i (i)}<Tile {id} size={{ w: i === 3 ? 2 : 1, h: 1 }} />{/each}
  <Grower />
</Wall>
