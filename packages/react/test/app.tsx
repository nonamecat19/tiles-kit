import { StrictMode, useEffect, useState } from 'react';
import { masonry } from '@tiles-kit/themes';
import {
  Bars,
  Button,
  Checkbox,
  Choices,
  Dialog,
  DialogClose,
  Field,
  Input,
  List,
  ListRow,
  ListTask,
  Notifications,
  Progress,
  Radio,
  Ring,
  Select,
  Slider,
  Switch,
  Tabs,
  Textarea,
  Theme,
  Tile,
  Tooltip,
  Wall,
  useNotifications,
} from '../src/index';
import type { Sizes } from '../src/index';

const log = (text: string) => ((globalThis as { log?: string[] }).log ??= []).push(text);
const SIZES: Sizes = {
  clock: { w: 2, h: 2 },
  mail: { w: 2, h: 1 },
  map: { w: 1, h: 1 },
  notes: { w: 1, h: 1 },
  extra: { w: 1, h: 1 },
};

function Walls() {
  const [order, setOrder] = useState(['clock', 'mail', 'map', 'notes']);
  const [opened, setOpened] = useState<string | null>(null);
  const [gap, setGap] = useState(12);
  return (
    <section id="walls">
      <Wall
        cols={4}
        gap={gap}
        editing={opened === null}
        opened={opened}
        onOpenedChange={setOpened}
        order={order}
        onOrderChange={setOrder}
        style={{ width: 600 }}
      >
        {(id) => (
          <Tile id={id} size={SIZES[id]} tone="c">
            {id}
          </Tile>
        )}
      </Wall>
      <output id="order">{order.join()}</output>
      <output id="opened">{String(opened)}</output>
      <button onClick={() => setOrder(['extra', ...order.filter((id) => id !== 'mail')])}>swap tiles</button>
      <button onClick={() => setOpened('map')}>open map</button>
      <button onClick={() => setGap(30)}>gap</button>
    </section>
  );
}

function Form() {
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(40);
  const [note, setNote] = useState('');
  const [name, setName] = useState('');
  return (
    <form
      id="form"
      onSubmit={(event) => {
        event.preventDefault();
        log(`submit ${name}`);
        setError(name === 'taken' ? 'This name is taken' : null);
      }}
    >
      <Field label="Name" hint="Anything" error={error}>
        <Input required value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Password">
        <Input type="password" reveal="Show" />
      </Field>
      <Field label="Volume">
        <Slider
          value={volume}
          onChange={(event) => setVolume(Math.min(80, event.target.valueAsNumber))}
          format={(v) => `${v} of 100`}
          marks={[
            { value: 0, label: 'Off' },
            { value: 100, label: 'Full' },
          ]}
        />
      </Field>
      <Field label="Note">
        <Textarea count max={10} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      <Field label="Room">
        <Select defaultValue="hall">
          <option value="hall">Hall</option>
          <option value="kitchen">Kitchen</option>
        </Select>
      </Field>
      <Choices legend="Seam" error={error ? 'Pick again' : undefined}>
        <Radio name="seam" value="thin" defaultChecked>
          Thin
        </Radio>
        <Radio name="seam" value="wide">
          Wide
        </Radio>
      </Choices>
      <Checkbox indeterminate hint="Some of them">
        All rooms
      </Checkbox>
      <Switch>Snap</Switch>
      <Button type="submit">Send</Button>
      <button type="button" onClick={() => (setNote('from code'), setVolume(10))}>
        fill
      </button>
    </form>
  );
}

function Dialogs() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(true);
  return (
    <section id="dialogs">
      <Button onClick={() => setOpen(true)}>Rename</Button>
      <Button onClick={() => setShown(false)}>drop dialog</Button>
      {shown && (
        <Dialog
          open={open}
          title="Name this wall"
          onClose={(value) => {
            log(`close ${value || 'none'}`);
            setOpen(false);
          }}
          onSubmit={(event) => {
            const data = new FormData(event.target);
            if (data.get('wall') === 'bad') event.preventDefault();
          }}
          actions={
            <>
              <DialogClose value="cancel">Cancel</DialogClose>
              <Button type="submit" value="save">
                Save
              </Button>
            </>
          }
        >
          <Field label="Wall name">
            <Input name="wall" required />
          </Field>
          <Button onClick={() => setOpen(false)}>From code</Button>
          <Button onClick={() => setShown(false)}>Unmount</Button>
        </Dialog>
      )}
    </section>
  );
}

function Greeting() {
  const { show } = useNotifications();
  useEffect(() => {
    const one = show({ title: 'Hello', duration: 60000 });
    return () => one.close();
  }, [show]);
  return (
    <Button
      id="notify"
      onClick={() =>
        show({ title: 'Saved', text: '<b>not html</b>', actions: [{ text: 'Undo', onClick: () => log('undo') }] })
      }
    >
      Notify
    </Button>
  );
}

function Data() {
  const [tab, setTab] = useState('size');
  const [items, setItems] = useState(['size', 'color', 'share']);
  const [value, setValue] = useState<number | null>(30);
  const [data, setData] = useState([
    { label: 'Mon', value: 3 },
    { label: 'Tue', value: 8 },
  ]);
  return (
    <section id="data">
      <Tabs
        label="Settings"
        items={items.map((id) => ({ id, label: id, content: `${id} content` }))}
        selected={tab}
        onSelectedChange={(id) => {
          log(`tab ${id}`);
          if (id !== 'share') setTab(id);
        }}
      />
      <Tabs
        id="free"
        label="Free"
        items={items.map((id) => ({ id, label: `free ${id}`, content: `${id} free content` }))}
        defaultSelected="color"
      />
      <button onClick={() => setItems(['color', 'more'])}>other tabs</button>
      <Tooltip text="Copies a link" delay={0}>
        <Button>Share it</Button>
      </Tooltip>
      <Progress label="Upload" value={value} waiting="Waiting" />
      <Ring label="Backup" value={value} />
      <button onClick={() => setValue(75)}>more</button>
      <button onClick={() => setValue(null)}>wait</button>
      <Bars label="Steps" data={data} labels="all" onSelect={(item) => log(`bar ${item.label}`)} />
      <button
        onClick={() =>
          setData([
            { label: 'Mon', value: 5 },
            { label: 'Tue', value: 1 },
            { label: 'Wed', value: 9 },
          ])
        }
      >
        new data
      </button>
      <List aria-label="Rooms">
        <ListRow href="#kitchen" note="Four tiles" current>
          Kitchen
        </ListRow>
        <ListRow onClick={() => log('hall')} end="5 min">
          Hall
        </ListRow>
        <ListTask defaultChecked>Buy grout</ListTask>
      </List>
      <List id="none" empty="Nothing here" />
    </section>
  );
}

export const App = () => (
  <StrictMode>
    <Theme theme={masonry} style={{ minHeight: 800, padding: 20 }}>
      <Notifications>
        <Walls />
        <Form />
        <Dialogs />
        <Data />
        <Greeting />
      </Notifications>
    </Theme>
  </StrictMode>
);
