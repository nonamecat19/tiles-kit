<script lang="ts">
  import { Button, Checkbox, Choices, Field, Input, Radio, Select, Slider, Switch, Textarea } from '../../src/index';
  import { log } from './scene.svelte';

  let error = $state<string | null>(null);
  let volume = $state(40);
  let note = $state('');
  let name = $state('');
</script>

<form
  id="form"
  onsubmit={(event) => {
    event.preventDefault();
    log(`submit ${name}`);
    error = name === 'taken' ? 'This name is taken' : null;
  }}
>
  <Field label="Name" hint="Anything" {error}><Input required bind:value={name} /></Field>
  <Field label="Password"><Input type="password" reveal="Show" /></Field>
  <Field label="Volume">
    <Slider
      bind:value={() => volume, (next) => (volume = Math.min(80, next ?? 0))}
      format={(v) => `${v} of 100`}
      marks={[
        { value: 0, label: 'Off' },
        { value: 100, label: 'Full' },
      ]}
    />
  </Field>
  <Field label="Note"><Textarea count max={10} rows={2} bind:value={note} /></Field>
  <Field label="Room">
    <Select defaultValue="kitchen">
      <option value="hall">Hall</option>
      <option value="kitchen">Kitchen</option>
    </Select>
  </Field>
  <Choices legend="Seam" error={error ? 'Pick again' : undefined}>
    <Radio name="seam" value="thin" defaultChecked>Thin</Radio>
    <Radio name="seam" value="wide">Wide</Radio>
  </Choices>
  <Checkbox indeterminate hint="Some of them">All rooms</Checkbox>
  <Switch>Snap</Switch>
  <Button type="submit">Send</Button>
  <button
    type="button"
    onclick={() => {
      note = 'from code';
      volume = 10;
    }}
  >
    fill
  </button>
</form>
