<script lang="ts">
  import { Tile, Wall } from '../../src/index';
  import { count, log, useScene } from './scene.svelte';

  const wrapped = useScene({ ids: ['a', 'b', 'c'], shown: true, follows: false });
</script>

{#if wrapped.shown}
  <Wall
    cols={4}
    gap={10}
    editing
    onLayout={count}
    onOrderChange={(order) => {
      log(`order ${order.join()}`);
      if (wrapped.follows) wrapped.ids = order;
    }}
    onError={(error) => log(error.code)}
    style="width:430px"
  >
    {#each wrapped.ids as id (id)}
      {#if id !== 'hidden'}<Tile {id}>{id}</Tile>{/if} text
    {/each}
  </Wall>
{/if}
