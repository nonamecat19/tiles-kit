<script lang="ts">
  import { Bars, Button, Card, Rating, Tabs, Tile, Wall } from '@tiles-kit/svelte';
  import type { WallApi } from '@tiles-kit/svelte';

  let wall = $state.raw<WallApi>();
  let opened = $state<string | null>(null);
  let tab = $state<'week' | 'rules'>('week');
  let picked = $state('');
  let stars = $state(3);

  const STEPS = [
    { label: 'Mon', value: 6200 },
    { label: 'Tue', value: 8100 },
  ];

  async function print() {
    await wall?.settled();
    window.print();
  }
</script>

{#snippet week()}
  <Bars label="Steps" data={STEPS} onSelect={(item) => (picked = item.label)} />
{/snippet}
{#snippet rules()}
  <Card title="Rules">
    A step counts once.
    {#snippet actions()}<Button look="soft">Edit</Button>{/snippet}
  </Card>
{/snippet}

<Button onclick={print}>Print</Button>
<Wall bind:this={wall} bind:opened>
  <Tile id="clock" size={{ w: 4, h: 2, upTo: { 4: { w: 4, h: 3 } } }} cut={{ br: { w: 1, h: 1 } }} tone="a">14:05</Tile>
  <Tile id="alarm" tileSlot="clock" tone="b" aria-label="Expand the clock" onPress={() => (opened = 'clock')}>+</Tile>
</Wall>
<Tabs
  label="Steps"
  items={[
    { id: 'week', label: 'Week', content: week },
    { id: 'rules', label: 'Rules', content: rules },
  ]}
  bind:selected={tab}
/>
<Rating aria-label="Taste" bind:value={() => stars, (next) => (stars = Math.max(next, 2))} />
<p>Picked: {picked}, stars: {stars}</p>
