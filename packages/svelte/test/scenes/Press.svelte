<script lang="ts">
  import { Tile, Wall } from '../../src/index';
  import { log } from './scene.svelte';
</script>

<Wall cols={2} style="width:300px">
  <Tile id="add" label="Alarm" tone="b" aria-label="Add an alarm" onPress={() => log('press')}>+</Tile>
  <Tile id="still" aria-label="Quiet" class="mine" onclick={() => log('still')}>text</Tile>
</Wall>
