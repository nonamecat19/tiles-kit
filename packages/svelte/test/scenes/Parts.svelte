<script lang="ts">
  import {
    Bars,
    Button,
    Dialog,
    Field,
    Input,
    List,
    ListRow,
    Notifications,
    Progress,
    Ring,
    Slider,
    Tabs,
    Textarea,
    Tooltip,
  } from '../../src/index';
  import { log, show, useScene } from './scene.svelte';
  import Teller from './Teller.svelte';

  const parts = useScene({
    round: 0,
    dialog: false,
    keep: false,
    dismiss: undefined as boolean | undefined,
    max: 5 as number | undefined,
    count: true,
    locale: 'de' as string | undefined,
    waiting: 'Waiting' as string | undefined,
    value: 0.5 as number | null,
    look: undefined as 'rows' | undefined,
    select: true,
    place: undefined as 'top' | 'bottom' | undefined,
    tone: 'a' as 'a' | 'b' | undefined,
    manual: false,
    format: true,
    control: 'input' as 'input' | 'other' | 'none',
    data: [
      { label: 'Mon', value: 1, day: 'mo' },
      { label: 'Tue', value: 2, day: 'tu' },
    ],
  });
  let field = $state.raw<ReturnType<typeof Field>>();
  let box = $state.raw<ReturnType<typeof Dialog>>();
  show({ parts, field: () => field, box: () => box });
</script>

<Notifications place={parts.place} tone={parts.tone}>
  <Teller name="notify" />
  <Dialog
    bind:this={box}
    bind:open={
      () => parts.dialog,
      (next) => {
        if (!parts.keep) parts.dialog = next;
      }
    }
    dismiss={parts.dismiss}
    onClose={(value) => log(`close ${value || 'none'}`)}
    title="Box"
  >
    <button type="button">inside</button>
  </Dialog>
  <Field bind:this={field} label="Named" error={parts.round > 1 ? 'Wrong' : null}>
    {#if parts.control === 'input'}<Input data-test="one" />{/if}
    {#if parts.control === 'other'}<Input data-test="two" />{/if}
  </Field>
  <Field label="Text"><Textarea id="text" max={parts.max} count={parts.count} defaultValue="seven!!" /></Field>
  <Field label="Level">
    <Slider id="level" defaultValue={20} format={parts.format ? (n) => `${n} dB` : undefined} />
  </Field>
  <Tooltip text="tip" delay={0}>
    {#snippet children(tip)}{#key parts.round}<button type="button" {...tip}>trigger</button>{/key}{/snippet}
  </Tooltip>
  <Progress
    id="done"
    label="Done"
    max={1}
    value={parts.value}
    format={{ style: 'percent', minimumFractionDigits: 1 }}
    locale={parts.locale}
    waiting={parts.waiting}
  />
  <Ring label="Ring" value={3} max={4} format={(value, max) => `${value} of ${max}`} />
  <Progress label="Unknown language" value={5} />
  <Bars
    label="Days"
    look={parts.look}
    data={parts.data}
    onSelect={parts.select ? ({ day }) => log(`day ${day}`) : undefined}
  />
  <Tabs
    label="Tabs"
    manual={parts.manual}
    items={[
      { id: 'x', label: 'x', content: 'x content' },
      { id: 'y', label: 'y', content: 'y content' },
    ]}
    onSelectedChange={(id) => log(`tab ${id}`)}
  />
  <Button href="#there" look="hot" data-router="">linked</Button>
  <List>
    <ListRow href="#row" class="mine" data-router="" current>row link</ListRow>
    <ListRow onclick={() => log('row')} disabled id="off">row off</ListRow>
    <ListRow id="plain">row plain</ListRow>
  </List>
</Notifications>
