<script lang="ts">
  import { flushSync } from 'svelte';
  import { Tile } from '../../src/index';
  import type { TileSize } from '../../src/index';
  import { show } from './scene.svelte';

  let size = $state<TileSize>({ w: 1, h: 1 });
  show({ grow: (next: TileSize) => flushSync(() => void (size = next)) });
</script>

<Tile id="grower" {size} />
