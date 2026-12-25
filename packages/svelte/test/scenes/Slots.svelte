<script lang="ts">
  import { Tile, Wall } from '../../src/index';
  import { count } from './scene.svelte';
</script>

<Wall cols={4} gap={10} onLayout={count} style="width:430px">
  <Tile id="a" tileSlot="left">first</Tile>
  <Tile id="b">second</Tile>
</Wall>
