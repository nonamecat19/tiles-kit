import { defineComponent, nextTick, reactive, ref } from 'vue';
import type { Component } from 'vue';
import { masonry } from '@tiles-kit/themes';
import * as kit from '../src/index';
import { count, give, log } from './page';

const { useNotifications: _, ...components } = kit;

const Walls = defineComponent({
  components,
  template: `
    <Wall
      ref="wall" class="mine" title="Rooms" :cols="4" :gap="state.gap" :editing="true" style="width: 430px"
      v-model:order="state.order" v-model:sizes="state.sizes" v-model:opened="state.opened"
      @layout="count" @pointerdown="log('pointerdown')"
    >
      <Tile
        v-for="id in state.order" :key="id" :id="id" :size="state.base[id]" :data-kept="id"
        :style="state.tinted ? 'color: red' : undefined"
      >{{ id }} {{ state.word }}</Tile>
      <template #tile="{ id }"><Tile v-if="state.doubled" :id="'x' + id" /></template>
    </Wall>
    <output id="state">{{ JSON.stringify([state.order, state.sizes, state.opened]) }}</output>`,
  setup() {
    const wall = ref<kit.WallApi | null>(null);
    const state = reactive({
      order: ['clock', 'mail', 'map'],
      sizes: {} as kit.Sizes,
      opened: null as string | null,
      base: { clock: { w: 2, h: 1 } } as Record<string, kit.TileSize>,
      gap: 10,
      word: '',
      tinted: true,
      doubled: false,
    });
    give({
      state,
      open: (id: string | null) => wall.value!.open(id),
      wallOpened: () => wall.value!.opened,
    });
    return { wall, state, log, count };
  },
});

const Mixed = defineComponent({
  components,
  template: `
    <Wall :cols="4" :gap="10" editing style="width: 430px" @update:order="(order) => log(order.join())">
      <Tile id="first" />
      <template v-if="state.many"><Tile v-for="(id, i) in state.left" :key="i" :id="id" /></template>
      <Tile v-if="state.middle" id="middle" />
      <Tile v-for="(id, i) in state.right" :key="i" :id="id" />
    </Wall>`,
  setup() {
    const state = reactive({ many: true, middle: true, left: ['a', 'b'], right: ['c', 'd'] });
    give({ state });
    return { state, log };
  },
});

const Rows = defineComponent({
  components,
  props: { ids: { type: Array, required: true } },
  template: `<Tile v-for="id in ids" :key="id" :id="id" />`,
});

const Nested = defineComponent({
  components: { ...components, Rows },
  template: `
    <Wall :cols="4" :gap="10" editing style="width: 430px" @update:order="(order) => (state.ids = order)">
      <Rows :ids="state.ids" />
    </Wall>`,
  setup() {
    const state = reactive({ ids: ['a', 'b', 'c'] });
    give({ state });
    return { state };
  },
});

const FORM = {
  name: 'Ann',
  lazy: 'slow',
  age: 7 as number | string,
  trimmed: 'x',
  note: 'note',
  room: 2 as unknown,
  rooms: ['b'] as unknown[],
  level: 20,
  pay: [20, 80] as [number, number],
  guests: 2 as number | null,
  query: 'tiles',
  stars: 3,
  skills: ['Vue'],
  all: false,
  picked: ['tea'] as string[],
  seam: 'thin',
  snap: true,
};

const Form = defineComponent({
  components,
  template: `
    <form id="form" @submit.prevent="log('submit')">
      <Field label="Name"><Input v-model="form.name" name="name" autocomplete="off" @input="log('input')" /></Field>
      <Field label="Lazy"><Input v-model.lazy="form.lazy" /></Field>
      <Field label="Age"><Input v-model.number="form.age" /></Field>
      <Field label="Trimmed"><Input v-model.trim="form.trimmed" /></Field>
      <Field label="Own"><Input value="start" :data-round="round" /></Field>
      <Field label="Note"><Textarea v-model="form.note" count /></Field>
      <Field label="Room">
        <Select v-model="form.room">
          <option v-for="n in 3" :key="n" :value="n">Room {{ n }}</option>
          <optgroup label="More"><option>attic</option></optgroup>
        </Select>
      </Field>
      <Field label="Rooms">
        <Select v-model="form.rooms" multiple><option v-for="id in ['a', 'b', 'c']" :value="id">{{ id }}</option></Select>
      </Field>
      <Field label="Level"><Slider v-model="form.level" @change="log('change')" /></Field>
      <Field label="Pay"><Range v-model="form.pay" :gap="10" /></Field>
      <Field label="Guests"><Stepper v-model="form.guests" :min="0" :max="9" /></Field>
      <Field label="Query"><Search v-model="form.query" @clear="log('clear')" /></Field>
      <Field label="Stars"><Rating v-model="form.stars" /></Field>
      <Field label="Skills"><Tags v-model="form.skills" /></Field>
      <Checkbox v-model="form.all">All</Checkbox>
      <Checkbox v-for="id in ['tea', 'milk']" :key="id" v-model="form.picked" :value="id">{{ id }}</Checkbox>
      <Radio v-for="id in ['thin', 'wide']" :key="id" v-model="form.seam" name="seam" :value="id">{{ id }}</Radio>
      <Switch v-model="form.snap">Snap</Switch>
      <ListTask v-model="form.all" note="All of them">Task</ListTask>
      <Button type="submit">Send</Button>
    </form>`,
  setup() {
    const form = reactive(structuredClone(FORM));
    const round = ref(0);
    give({ form, again: () => void round.value++, read: () => JSON.parse(JSON.stringify(form)) });
    return { form, round, log };
  },
});

const Hidden = defineComponent({
  components,
  template: `
    <Textarea v-show="shown" class="part" aria-label="Plain" style="color: red" />
    <Field label="Counted"><Textarea v-show="shown" class="part" default-value="abc" count /></Field>
    <Field label="Level"><Slider v-show="shown" class="part" :marks="[{ value: 5 }]" /></Field>
    <Field label="Pay"><Range v-show="shown" class="part" :default-value="[20, 80]" /></Field>
    <List v-show="shown" class="part" empty="Nothing" />
    <Menu v-show="shown"><template #trigger><Button class="part">Menu</Button></template><MenuItem>One</MenuItem></Menu>
    <Popover v-show="shown"><template #trigger><Button class="part">Card</Button></template>text</Popover>
    <Tooltip v-show="shown" text="tip"><Button class="part">Tip</Button></Tooltip>
    <Input v-show="shown" class="part" aria-label="Single" />`,
  setup() {
    const shown = ref(true);
    give({ toggle: () => void (shown.value = !shown.value) });
    return { shown };
  },
});

const Kept = defineComponent({
  components,
  template: `
    <Input :model-value="'Ann'" aria-label="Name" />
    <Textarea :model-value="'note'" aria-label="Note" />
    <Select :model-value="'b'" aria-label="Room"><option>a</option><option>b</option></Select>
    <Slider :model-value="20" aria-label="Level" />
    <Checkbox :model-value="false" @update:model-value="log">All</Checkbox>
    <Radio v-for="id in ['thin', 'wide']" :key="id" model-value="thin" name="seam" :value="id">{{ id }}</Radio>
    <Switch :model-value="true">Snap</Switch>
    <Tabs :items="[{ id: 'x', label: 'x' }, { id: 'y', label: 'y' }]" label="Tabs" selected="x">
      <template #label="{ item }">tab {{ item.label }}</template>
      <template #panel-y>why</template>
      <template #panel="{ item }">panel {{ item.id }}</template>
    </Tabs>`,
  setup: () => ({ log: (value: unknown) => log(String(value)) }),
});

const Charts = defineComponent({
  components,
  template: `
    <template v-if="state.shown">
      <Bars label="Days" :data="state.data" labels="all" @select="(item) => log(item.label)" />
      <Donut label="Share" :data="state.data" v-model:selected="state.picked"><template #label>Shares</template></Donut>
      <Notifications ref="notes" :words="state.words" />
      <Field ref="field" label="Name" error="Bad"><Input ref="input" autofocus /></Field>
      <Menu><template #trigger><Button :key="state.round">More</Button></template><MenuItem>One</MenuItem></Menu>
      <Tooltip text="tip" :delay="0"><Button :key="state.round">Tip</Button></Tooltip>
      <Dialog v-model:open="state.open" title="Box" close-label="Close"><p>inside</p></Dialog>
      <Disclosure v-model:open="state.more" title="Fold">text</Disclosure>
      <Theme :theme="theme"><Wall :cols="2" style="width: 200px"><Tile id="a" /></Wall></Theme>
    </template>`,
  setup() {
    const notes = ref<kit.Notify | null>(null);
    const field = ref<Partial<kit.FieldApi> | null>(null);
    const input = ref<{ element: HTMLInputElement } | null>(null);
    const state = reactive({
      shown: true,
      open: false,
      more: false,
      round: 0,
      picked: null as number | null,
      words: { info: 'Note' },
      data: [
        { label: 'Mon', value: 1 },
        { label: 'Tue', value: 2 },
      ],
    });
    give({
      state,
      notes: () => notes.value!.show({ title: 'Hello', duration: 0 }),
      parts: () => [input.value!.element.localName, field.value!.control === input.value!.element],
    });
    return { notes, field, input, state, log, theme: masonry };
  },
});

export const TEMPLATES: Record<string, Component> = {
  walls: Walls,
  mixed: Mixed,
  nested: Nested,
  form: Form,
  kept: Kept,
  hidden: Hidden,
  charts: Charts,
};

give({ tick: nextTick });
