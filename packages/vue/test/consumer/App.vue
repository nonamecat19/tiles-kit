<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { masonry } from '@tiles-kit/themes';
import type { Sizes, WallApi } from '@tiles-kit/vue';
import {
  Checkbox,
  Dialog,
  Field,
  Input,
  Menu,
  MenuItem,
  Radio,
  Range,
  Rating,
  Search,
  Select,
  Slider,
  Stepper,
  Switch,
  Tags,
  Textarea,
  Theme,
  Tile,
  Wall,
  Button,
} from '@tiles-kit/vue';

const wall = ref<WallApi | null>(null);
const order = ref<string[]>(['clock', 'mail', 'map']);
const sizes = ref<Sizes>({});
const opened = ref<string | null>(null);
const open = ref(false);
const shown = ref(true);
const form = reactive({
  name: 'Ann',
  age: 7 as number | string,
  note: 'note',
  room: 'hall',
  level: 20,
  pay: [20, 80] as [number, number],
  guests: 2 as number | null,
  query: 'tiles',
  stars: 3 as number | null,
  skills: ['Vue'],
  all: false,
  picked: ['tea'] as string[],
  seam: 'thin',
  snap: false,
});
const state = computed(() => JSON.stringify({ order: order.value, sizes: sizes.value, opened: opened.value, ...form }));

function refill() {
  Object.assign(form, { name: 'Bob', note: 'more', room: 'attic', level: 60, query: '', all: true, seam: 'wide' });
  form.skills.push('Svelte');
  order.value = ['map', 'clock', 'mail'];
}
</script>

<template>
  <Theme :theme="masonry" mode="light" page>
    <Wall
      ref="wall"
      v-model:order="order"
      v-model:sizes="sizes"
      v-model:opened="opened"
      :cols="4"
      :gap="10"
      editing
      style="width: 430px"
    >
      <template #tile="{ id }">
        <Tile :id="id" :size="{ w: id === 'clock' ? 2 : 1, h: 1 }">{{ id }}</Tile>
      </template>
    </Wall>
    <Field label="Name"><Input v-model.trim="form.name" /></Field>
    <Field label="Age"><Input v-model.number="form.age" /></Field>
    <Field label="Note"><Textarea v-show="shown" v-model="form.note" /></Field>
    <Field label="Room">
      <Select v-model="form.room">
        <option value="hall">Hall</option>
        <option value="attic">Attic</option>
      </Select>
    </Field>
    <Field label="Level"><Slider v-show="shown" v-model="form.level" /></Field>
    <Field label="Pay"><Range v-model="form.pay" :gap="10" /></Field>
    <Field label="Guests"><Stepper v-model="form.guests" :min="0" :max="9" /></Field>
    <Field label="Query"><Search v-model="form.query" /></Field>
    <Field label="Stars"><Rating v-model="form.stars" /></Field>
    <Field label="Skills"><Tags v-model="form.skills" /></Field>
    <Checkbox v-model="form.all">All</Checkbox>
    <Checkbox v-for="id in ['tea', 'milk']" :key="id" v-model="form.picked" :value="id">{{ id }}</Checkbox>
    <Radio v-for="id in ['thin', 'wide']" :key="id" v-model="form.seam" name="seam" :value="id">{{ id }}</Radio>
    <Switch v-model="form.snap">Snap</Switch>
    <Menu v-show="shown">
      <template #trigger><Button>More</Button></template>
      <MenuItem @click="open = true">Rename</MenuItem>
    </Menu>
    <Dialog v-model:open="open" title="Box" close-label="Close">inside</Dialog>
    <Button @click="refill">Refill</Button>
    <Button @click="wall?.open('map')">Open map</Button>
    <Button @click="shown = !shown">Toggle</Button>
    <output id="state">{{ state }}</output>
  </Theme>
</template>
