import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';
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
import { log } from './page';

const SIZES: Sizes = {
  clock: { w: 2, h: 2 },
  mail: { w: 2, h: 1 },
  map: { w: 1, h: 1 },
  notes: { w: 1, h: 1 },
  extra: { w: 1, h: 1 },
};

const Walls = defineComponent(() => {
  const order = ref(['clock', 'mail', 'map', 'notes']);
  const opened = ref<string | null>(null);
  const gap = ref(12);
  return () =>
    h('section', { id: 'walls' }, [
      h(
        Wall,
        {
          cols: 4,
          gap: gap.value,
          editing: opened.value === null,
          opened: opened.value,
          'onUpdate:opened': (id: string | null) => (opened.value = id),
          order: order.value,
          'onUpdate:order': (next: string[]) => (order.value = next),
          style: { width: '600px' },
        },
        { tile: ({ id }: { id: string }) => h(Tile, { id, size: SIZES[id], tone: 'c' }, () => id) },
      ),
      h('output', { id: 'order' }, order.value.join()),
      h('output', { id: 'opened' }, String(opened.value)),
      h(
        'button',
        { onClick: () => (order.value = ['extra', ...order.value.filter((id) => id !== 'mail')]) },
        'swap tiles',
      ),
      h('button', { onClick: () => (opened.value = 'map') }, 'open map'),
      h('button', { onClick: () => (gap.value = 30) }, 'gap'),
    ]);
});

const Form = defineComponent(() => {
  const error = ref<string | null>(null);
  const volume = ref(40);
  const note = ref('');
  const name = ref('');
  const submit = (event: Event) => {
    event.preventDefault();
    log(`submit ${name.value}`);
    error.value = name.value === 'taken' ? 'This name is taken' : null;
  };
  return () =>
    h('form', { id: 'form', onSubmit: submit }, [
      h(Field, { label: 'Name', hint: 'Anything', error: error.value }, () =>
        h(Input, {
          required: true,
          modelValue: name.value,
          'onUpdate:modelValue': (next: string) => (name.value = next),
        }),
      ),
      h(Field, { label: 'Password' }, () => h(Input, { type: 'password', reveal: 'Show' })),
      h(Field, { label: 'Volume' }, () =>
        h(Slider, {
          modelValue: volume.value,
          'onUpdate:modelValue': (next: number) => (volume.value = Math.min(80, next)),
          format: (v: number) => `${v} of 100`,
          marks: [
            { value: 0, label: 'Off' },
            { value: 100, label: 'Full' },
          ],
        }),
      ),
      h(Field, { label: 'Note' }, () =>
        h(Textarea, {
          count: true,
          max: 10,
          rows: 2,
          modelValue: note.value,
          'onUpdate:modelValue': (next: string) => (note.value = next),
        }),
      ),
      h(Field, { label: 'Room' }, () =>
        h(Select, { defaultValue: 'hall' }, () => [
          h('option', { value: 'hall' }, 'Hall'),
          h('option', { value: 'kitchen' }, 'Kitchen'),
        ]),
      ),
      h(Choices, { legend: 'Seam', error: error.value ? 'Pick again' : undefined }, () => [
        h(Radio, { name: 'seam', value: 'thin', defaultChecked: true }, () => 'Thin'),
        h(Radio, { name: 'seam', value: 'wide' }, () => 'Wide'),
      ]),
      h(Checkbox, { indeterminate: true, hint: 'Some of them' }, () => 'All rooms'),
      h(Switch, null, () => 'Snap'),
      h(Button, { type: 'submit' }, () => 'Send'),
      h(
        'button',
        {
          type: 'button',
          onClick: () => {
            note.value = 'from code';
            volume.value = 10;
          },
        },
        'fill',
      ),
    ]);
});

const Dialogs = defineComponent(() => {
  const open = ref(false);
  const shown = ref(true);
  return () =>
    h('section', { id: 'dialogs' }, [
      h(Button, { onClick: () => (open.value = true) }, () => 'Rename'),
      h(Button, { onClick: () => (shown.value = false) }, () => 'drop dialog'),
      shown.value
        ? h(
            Dialog,
            {
              open: open.value,
              title: 'Name this wall',
              'onUpdate:open': (next: boolean) => (open.value = next),
              onClose: (value: string) => log(`close ${value || 'none'}`),
              onSubmit: (event: SubmitEvent) => {
                const data = new FormData(event.target as HTMLFormElement);
                if (data.get('wall') === 'bad') event.preventDefault();
              },
            },
            {
              actions: () => [
                h(DialogClose, { value: 'cancel' }, () => 'Cancel'),
                h(Button, { type: 'submit', value: 'save' }, () => 'Save'),
              ],
              default: () => [
                h(Field, { label: 'Wall name' }, () => h(Input, { name: 'wall', required: true })),
                h(Button, { onClick: () => (open.value = false) }, () => 'From code'),
                h(Button, { onClick: () => (shown.value = false) }, () => 'Unmount'),
              ],
            },
          )
        : null,
    ]);
});

const Greeting = defineComponent(() => {
  const { show } = useNotifications();
  let close: (() => void) | undefined;
  onMounted(() => {
    const one = show({ title: 'Hello', duration: 60000 });
    close = () => one.close();
  });
  onBeforeUnmount(() => close?.());
  return () =>
    h(
      Button,
      {
        id: 'notify',
        onClick: () =>
          show({ title: 'Saved', text: '<b>not html</b>', actions: [{ text: 'Undo', onClick: () => log('undo') }] }),
      },
      () => 'Notify',
    );
});

const Data = defineComponent(() => {
  const tab = ref('size');
  const items = ref(['size', 'color', 'share']);
  const value = ref<number | null>(30);
  const data = ref([
    { label: 'Mon', value: 3 },
    { label: 'Tue', value: 8 },
  ]);
  return () =>
    h('section', { id: 'data' }, [
      h(Tabs, {
        label: 'Settings',
        items: items.value.map((id) => ({ id, label: id, content: `${id} content` })),
        selected: tab.value,
        'onUpdate:selected': (id: string) => {
          log(`tab ${id}`);
          if (id !== 'share') tab.value = id;
        },
      }),
      h(Tabs, {
        id: 'free',
        label: 'Free',
        items: items.value.map((id) => ({ id, label: `free ${id}`, content: `${id} free content` })),
        defaultSelected: 'color',
      }),
      h('button', { onClick: () => (items.value = ['color', 'more']) }, 'other tabs'),
      h(Tooltip, { text: 'Copies a link', delay: 0 }, () => h(Button, null, () => 'Share it')),
      h(Progress, { label: 'Upload', value: value.value, waiting: 'Waiting' }),
      h(Ring, { label: 'Backup', value: value.value }),
      h('button', { onClick: () => (value.value = 75) }, 'more'),
      h('button', { onClick: () => (value.value = null) }, 'wait'),
      h(Bars, {
        label: 'Steps',
        data: data.value,
        labels: 'all',
        onSelect: (item: { label: string }) => log(`bar ${item.label}`),
      }),
      h(
        'button',
        {
          onClick() {
            data.value[0]!.value = 5;
            data.value[1]!.value = 1;
            data.value.push({ label: 'Wed', value: 9 });
          },
        },
        'new data',
      ),
      h(List, { 'aria-label': 'Rooms' }, () => [
        h(ListRow, { href: '#kitchen', note: 'Four tiles', current: true }, () => 'Kitchen'),
        h(ListRow, { onClick: () => log('hall'), end: '5 min' }, () => 'Hall'),
        h(ListTask, { defaultChecked: true }, () => 'Buy grout'),
      ]),
      h(List, { id: 'none', empty: 'Nothing here' }),
    ]);
});

export const App = defineComponent(
  () => () =>
    h(Theme, { theme: masonry, style: { minHeight: '800px', padding: '20px' } }, () =>
      h(Notifications, null, () => [h(Walls), h(Form), h(Dialogs), h(Data), h(Greeting)]),
    ),
);
