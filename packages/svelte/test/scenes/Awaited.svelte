<script lang="ts">
  import { Tile, Wall } from '../../src/index';
  import type { WallApi } from '../../src/index';
  import { count, gate, log, useScene, keepStage } from './scene.svelte';

  const awaited = useScene({ more: false, slow: false, opened: 'mail' as string | null, gap: 10 });
  let stage = $state.raw<WallApi>();
  keepStage(() => stage);
</script>

<Wall
  bind:this={stage}
  cols={4}
  gap={awaited.gap}
  bind:opened={() => awaited.opened, () => {}}
  onOpenedChange={(id) => log(`opened ${id}`)}
  onLayout={count}
  onError={(error) => log(error.code)}
  style="width:430px"
>
  <Tile id="first" />
  {#if awaited.more}<Tile id="mail" />{/if}
  {#if awaited.slow}{#await gate then}<Tile id="slow" />{/await}{/if}
</Wall>
