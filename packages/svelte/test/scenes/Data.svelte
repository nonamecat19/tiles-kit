<script lang="ts">
  import { Bars, Button, List, ListRow, ListTask, Progress, Ring, Tabs, Tooltip } from '../../src/index';
  import { log } from './scene.svelte';

  let tab = $state('size');
  let items = $state(['size', 'color', 'share']);
  let value = $state<number | null>(30);
  let data = $state([
    { label: 'Mon', value: 3 },
    { label: 'Tue', value: 8 },
  ]);
</script>

<section id="data">
  <Tabs
    label="Settings"
    items={items.map((id) => ({ id, label: id, content: `${id} content` }))}
    bind:selected={
      () => tab,
      (next) => {
        if (next && next !== 'share') tab = next;
      }
    }
    onSelectedChange={(id) => log(`tab ${id}`)}
  />
  <Tabs
    id="free"
    label="Free"
    items={items.map((id) => ({ id, label: `free ${id}`, content: `${id} free content` }))}
    defaultSelected="color"
  />
  <button onclick={() => (items = ['color', 'more'])}>other tabs</button>
  <Tooltip text="Copies a link" delay={0}>
    {#snippet children(tip)}<Button {...tip}>Share it</Button>{/snippet}
  </Tooltip>
  <Progress label="Upload" {value} waiting="Waiting" />
  <Ring label="Backup" {value} />
  <button onclick={() => (value = 75)}>more</button>
  <button onclick={() => (value = null)}>wait</button>
  <Bars label="Steps" {data} labels="all" onSelect={(item) => log(`bar ${item.label}`)} />
  <button onclick={() => data.push({ label: 'Wed', value: 9 })}>new data</button>
  <List aria-label="Rooms">
    <ListRow href="#kitchen" note="Four tiles" current>Kitchen</ListRow>
    <ListRow onclick={() => log('hall')} end="5 min">Hall</ListRow>
    <ListTask defaultChecked>Buy grout</ListTask>
  </List>
  <List id="none" empty="Nothing here" />
</section>
