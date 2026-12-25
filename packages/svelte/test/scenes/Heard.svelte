<script lang="ts">
  import { Checkbox, Input, Radio, Search, Select, Slider, Stepper, Switch, Textarea } from '../../src/index';
  import { log } from './scene.svelte';

  let text = $state('');
  let note = $state('');
  let query = $state('');
  let room = $state('hall');
  let level = $state(20);
  let guests = $state<number | null>(1);
  let done = $state(false);
  let some = $state(true);
  let on = $state(false);
  let seam = $state<string>();
</script>

<Input aria-label="Text" bind:value={text} oninput={() => log(`text ${text}`)} />
<Textarea aria-label="Note" bind:value={note} oninput={() => log(`note ${note}`)} />
<Search
  aria-label="Query"
  bind:value={query}
  oninput={() => log(`query ${query}`)}
  onClear={() => log(`clear ${query}`)}
/>
<Select aria-label="Room" bind:value={room} onchange={() => log(`room ${room}`)}>
  <option value="hall">Hall</option>
  <option value="study">Study</option>
</Select>
<Slider aria-label="Level" bind:value={level} oninput={() => log(`level ${level}`)} />
<Stepper aria-label="Guests" bind:value={guests} oninput={() => log(`guests ${guests}`)} />
<Checkbox bind:checked={done} bind:indeterminate={some} onchange={() => log(`done ${done} ${some}`)}>Done</Checkbox>
<Switch bind:checked={on} onchange={() => log(`on ${on}`)}>On</Switch>
<Radio value="wide" bind:group={seam} onchange={() => log(`seam ${seam}`)}>Wide</Radio>
