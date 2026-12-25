<script lang="ts">
  import { Donut, Field, Radio, Select, Slider } from '../../src/index';
  import { log, useScene } from './scene.svelte';

  const DATA = [
    { label: 'Rent', value: 600 },
    { label: 'Food', value: 300 },
  ];
  const held = useScene({ max: 100, step: 1, isRefused: true });
  let level = $state(150);
  let first = $state(20);
  let free = $state<number>();
  let kept = $state(30);
  let room = $state('attic');
  let rooms = $state(['attic', 'yard']);
  let seam = $state('wide');
  let picked = $state<number | null>(null);
</script>

<form id="form">
  <Field label="Level"><Slider bind:value={level} max={held.max} step={held.step} /></Field>
  <Field label="First"><Slider name="first" bind:value={first} /></Field>
  <Field label="Free"><Slider name="free" bind:value={free} /></Field>
  <Field label="Kept"><Slider name="kept" bind:value={() => kept, (next) => held.isRefused || (kept = next)} /></Field>
  <Field label="Room">
    <Select name="room" bind:value={() => room, (next) => held.isRefused || (room = next)}>
      <option value="hall">Hall</option><option value="attic">Attic</option>
    </Select>
  </Field>
  <Field label="Rooms">
    <Select name="rooms" multiple bind:value={() => rooms, (next) => held.isRefused || (rooms = next)}>
      <option value="hall">Hall</option><option value="attic">Attic</option><option value="yard">Yard</option>
    </Select>
  </Field>
  {#each ['thin', 'wide'] as value (value)}
    <Radio name="seam" {value} checked={seam === value} onchange={() => held.isRefused || (seam = value)}>
      {value}
    </Radio>
  {/each}
  <Radio name="look" value="a">Look a</Radio>
  <Radio name="look" value="b">Look b</Radio>
  <button type="reset">Reset</button>
</form>
<Donut label="Spending" data={DATA} bind:selected={picked} onSelect={(_, index) => log(`${index} ${picked}`)} />
<output id="state">{JSON.stringify({ level, first, free, kept, room, rooms, seam, picked })}</output>
