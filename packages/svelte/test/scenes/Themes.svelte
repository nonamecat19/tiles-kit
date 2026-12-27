<script lang="ts">
  import { extendTheme, flaps, masonry } from '@tiles-kit/themes';
  import { Theme, Tile, Wall } from '../../src/index';
  import { count, useScene } from './scene.svelte';

  const spaced = extendTheme(masonry, { name: 'masonry', wall: { gap: 33 } });
  const themes = { masonry, spaced, flaps };
  const scene = useScene({ first: 'masonry' as keyof typeof themes, mode: 'dark' as 'light' | 'dark', late: false });
</script>

<Theme id="one" theme={themes[scene.first]} page>
  <Wall cols={2} onLayout={count} style="width:300px">
    <Tile id="a" />
    <Tile id="b" />
  </Wall>
</Theme>
<Theme id="two" theme={masonry} mode={scene.mode} />
<Theme id="three" theme={flaps}>
  <Theme id="four" theme={masonry} />
  {#if scene.late}<Theme id="five" theme={flaps} mode="dark" />{/if}
</Theme>
