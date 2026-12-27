<script lang="ts">
  import '@tiles-kit/svelte/css';
  import {
    Bars,
    Button,
    Card,
    Checkbox,
    Dialog,
    DialogClose,
    Field,
    Input,
    ListRow,
    Menu,
    MenuItem,
    Notifications,
    Tabs,
    Theme,
    Tile,
    Tooltip,
    Wall,
  } from '@tiles-kit/svelte';
  import type { RangeValue, Sizes, WallApi } from '@tiles-kit/svelte';
  import { extendTheme, masonry } from '@tiles-kit/themes';

  type Room = 'hall' | 'study';
  const mine = extendTheme(masonry, { name: 'mine', wall: { gap: 6 } });
  let order = $state<Room[]>(['hall', 'study']);
  let opened = $state<Room | null>(null);
  let sizes = $state<Sizes>({ hall: { w: 2, h: 2 } });
  let stage = $state.raw<WallApi<Room>>();
  let name = $state('Hall');
  let done = $state(false);
  let renaming = $state(false);
  let tab = $state<Room>('hall');
  const pay: RangeValue = [1, 2];
</script>

<Theme theme={mine} mode="dark" page nonce="n">
  <Notifications>
    <Wall
      bind:this={stage}
      bind:order
      bind:opened
      bind:sizes
      cols={6}
      breaks={{ 0: 2, 700: 6 }}
      onOrderChange={(next) => next satisfies Room[]}
    >
      {#snippet children(id)}
        <Tile {id} size={{ w: 3, h: 2, upTo: { 4: { w: 2, h: 2 } } }} cut={{ br: { w: 1, h: 1 } }}>{id}</Tile>
      {/snippet}
    </Wall>
    <Wall><Tile id="hall" material="glass" onPress={({ currentTarget }) => currentTarget.type} /></Wall>
    <Field label="Name" hint="Any"><Input bind:value={name} required /></Field>
    <Checkbox bind:checked={done} hint="Hint">Done {pay[0]}</Checkbox>
    <Tabs
      label="Rooms"
      items={[
        { id: 'hall', label: 'Hall', content: 'x' },
        { id: 'study', label: 'Study', content: 'y' },
      ]}
      bind:selected={tab}
    />
    <Bars label="Steps" data={[{ label: 'Mon', value: 1, date: 'x' }]} onSelect={({ date }) => date satisfies string} />
    <Button look="hot" onclick={(event) => event.currentTarget.formNoValidate}>Save</Button>
    <Button href="#help" tone="b">Help</Button>
    <!-- @ts-expect-error -->
    <Button look="cold">Save</Button>
    <!-- @ts-expect-error -->
    <Tile size={{ w: 1, h: 1 }} />
    <!-- @ts-expect-error -->
    <Card href="#x" actions="Do" />
    <ListRow onclick={(event) => event.currentTarget.form}>Study</ListRow>
    <Menu>
      {#snippet trigger(props)}<Button {...props}>More</Button>{/snippet}
      <MenuItem onclick={() => (renaming = true)}>Rename</MenuItem>
    </Menu>
    <Tooltip text="Help">{#snippet children(tip)}<Button {...tip}>?</Button>{/snippet}</Tooltip>
    <Dialog bind:open={renaming} title="Rename" onSubmit={(event) => new FormData(event.target)}>
      {#snippet actions()}<DialogClose value="no">Cancel</DialogClose>{/snippet}
      {opened}
      {stage?.opened()}
    </Dialog>
  </Notifications>
</Theme>
