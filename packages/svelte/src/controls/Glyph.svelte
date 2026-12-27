<script lang="ts">
  import { GLYPHS } from '@tiles-kit/binding';
  import type { GlyphName } from '@tiles-kit/binding';

  let { name }: { name: GlyphName } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true"><path d={GLYPHS[name]} /></svg>
