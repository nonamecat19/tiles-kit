<script lang="ts">
  import { Tile } from '../../src/index';
  import type { TileProps } from '../../src/index';

  let { children, ...rest }: TileProps = $props();
</script>

<Tile {...rest}><b>{@render children?.()}</b></Tile>
