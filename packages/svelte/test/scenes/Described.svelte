<script lang="ts">
  import { Field, Input, Tooltip } from '../../src/index';
  import { useScene } from './scene.svelte';

  const scene = useScene({ hint: null as string | null, error: 'Bad' as string | null, name: false });
</script>

<Field label="Hinted" hint={scene.hint} error={scene.error}><Input data-test="hinted" /></Field>
<Field label="Tipped" hint="Help" error={scene.error}>
  <Tooltip text="tip" label={scene.name}>
    {#snippet children(tip)}<Input data-test="tipped" {...tip} />{/snippet}
  </Tooltip>
</Field>
