<script lang="ts">
  import { Notifications } from '../../src/index';
  import { useScene } from './scene.svelte';
  import Teller from './Teller.svelte';

  const scene = useScene({ one: true, two: true, max: 1, label: 'Second' });
</script>

{#if scene.one}<Notifications max={scene.max} label="First"><Teller name="one" /></Notifications>{/if}
{#if scene.two}<Notifications label={scene.label}><Teller name="two" /></Notifications>{/if}
