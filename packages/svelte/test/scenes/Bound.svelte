<script lang="ts">
  import {
    Button,
    Checkbox,
    Disclosure,
    Field,
    FileInput,
    Input,
    ListTask,
    Menu,
    MenuCheck,
    MenuItem,
    Popover,
    Radio,
    Range,
    Rating,
    Search,
    Select,
    Slider,
    Stepper,
    Switch,
    Tabs,
    Tags,
    Textarea,
    Tile,
    Wall,
  } from '../../src/index';
  import type { RangeValue, Sizes } from '../../src/index';
  import { useScene } from './scene.svelte';

  const scene = useScene({
    text: 'a',
    note: 'b',
    query: 'c',
    room: 'hall',
    level: 20,
    guests: 1 as number | null,
    pay: [20, 80] as RangeValue,
    tags: ['x'] as readonly string[],
    stars: 1,
    done: false,
    some: true,
    task: false,
    on: false,
    seam: 'thin' as string | undefined,
    grid: false,
    more: false,
    menu: false as boolean | undefined,
    popover: false as boolean | undefined,
    tab: 'one' as 'one' | 'two' | undefined,
    order: ['a', 'b'],
    sizes: undefined as Sizes | undefined,
  });
  let files = $state<FileList | null>();
</script>

<form id="form">
  <Field label="Text"><Input bind:value={scene.text} /></Field>
  <Field label="Note"><Textarea bind:value={scene.note} /></Field>
  <Field label="Query"><Search bind:value={scene.query} /></Field>
  <Field label="Room">
    <Select bind:value={scene.room}><option value="hall">Hall</option><option value="study">Study</option></Select>
  </Field>
  <Field label="Level"><Slider bind:value={scene.level} /></Field>
  <Field label="Guests"><Stepper bind:value={scene.guests} /></Field>
  <Field label="Pay"><Range bind:value={scene.pay} /></Field>
  <Field label="Tags"><Tags bind:value={scene.tags} /></Field>
  <Field label="Stars"><Rating bind:value={scene.stars} /></Field>
  <Field label="Photo"><FileInput bind:files /></Field>
  <Checkbox bind:checked={scene.done} bind:indeterminate={scene.some}>Done</Checkbox>
  <ul><ListTask bind:checked={scene.task}>Task</ListTask></ul>
  <Switch bind:checked={scene.on}>On</Switch>
  <Radio name="seam" value="thin" bind:group={scene.seam}>Thin</Radio>
  <Radio name="seam" value="wide" bind:group={scene.seam}>Wide</Radio>
</form>
<Disclosure title="More" bind:open={scene.more}>text</Disclosure>
<Menu bind:open={scene.menu}>
  {#snippet trigger(props)}<Button {...props}>Menu</Button>{/snippet}
  <MenuCheck bind:checked={scene.grid}>Grid</MenuCheck>
  <MenuItem>Item</MenuItem>
</Menu>
<Popover title="Popover" bind:open={scene.popover}>
  {#snippet trigger(props)}<Button {...props}>Popover</Button>{/snippet}
  text
</Popover>
<Tabs
  label="Tabs"
  bind:selected={scene.tab}
  items={[
    { id: 'one', label: 'One', content: '1' },
    { id: 'two', label: 'Two', content: '2' },
  ]}
/>
<Wall cols={3} editing bind:order={scene.order} bind:sizes={scene.sizes} style="width:320px">
  {#snippet children(id)}<Tile {id} />{/snippet}
</Wall>
<output id="state">{JSON.stringify({ ...scene, files: files?.length ?? 0 })}</output>
