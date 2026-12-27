<script lang="ts">
  import { Button, Checkbox, Choices, Field, Input, Range, Select, Stepper, Tags } from '@tiles-kit/svelte';
  import type { FieldControl, RangeValue } from '@tiles-kit/svelte';

  const TAKEN = ['Ann'];

  let name = $state('');
  let room = $state('hall');
  let guests = $state<number | null>(2);
  let pay = $state<RangeValue>([20, 80]);
  let tags = $state(['window']);
  let tea = $state(true);
  let lunch = $state(false);
  let taken = $state<string | null>(null);
  let sent = $state('');

  const seats = ({ validity }: FieldControl) => (validity.rangeOverflow ? 'The room has 6 seats' : '');

  function send(event: SubmitEvent) {
    event.preventDefault();
    taken = TAKEN.includes(name) ? 'This name is taken' : null;
    if (!taken) sent = JSON.stringify({ name, room, guests, pay, tags, tea, lunch });
  }
</script>

<form onsubmit={send}>
  <Field label="Name" hint="As in the passport" error={taken}>
    <Input bind:value={name} required />
  </Field>
  <Field label="Room">
    <Select bind:value={room}>
      <option value="hall">Hall</option>
      <option value="attic">Attic</option>
    </Select>
  </Field>
  <Field label="Guests" message={seats}>
    <Stepper bind:value={guests} min={1} max={6} />
  </Field>
  <Field label="Price"><Range bind:value={pay} gap={10} /></Field>
  <Field label="Tags"><Tags bind:value={tags} /></Field>
  <Choices legend="Extras">
    <Checkbox bind:checked={tea}>Tea</Checkbox>
    <Checkbox bind:checked={lunch}>Lunch</Checkbox>
  </Choices>
  <Button type="submit">Book</Button>
  <output>{sent}</output>
</form>
