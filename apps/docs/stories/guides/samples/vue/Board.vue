<script setup lang="ts">
import { ref } from 'vue';
import { Field, Slider, Switch, Tile, Wall } from '@tiles-kit/vue';
import type { Sizes } from '@tiles-kit/vue';

const TILES = {
  clock: { size: { w: 3, h: 2 }, tone: 'a', text: '14:05' },
  mail: { size: { w: 2, h: 1 }, tone: 'b', text: '7 messages' },
  map: { size: { w: 1, h: 1 }, tone: 'c', text: 'Map' },
  tasks: { size: { w: 2, h: 1 }, tone: 'd', text: '4 tasks' },
} as const;

type Id = keyof typeof TILES;

const order = ref(Object.keys(TILES) as Id[]);
const sizes = ref<Sizes>({});
const editing = ref(true);
const gap = ref(12);
</script>

<template>
  <Switch v-model="editing">Editing</Switch>
  <Field label="Gap">
    <Slider v-model="gap" :max="32" :format="(value) => `${value} px`" />
  </Field>
  <Wall v-model:order="order" v-model:sizes="sizes" :cols="6" :gap="gap" :editing="editing">
    <template #tile="{ id }">
      <Tile :id="id" :size="TILES[id].size" :tone="TILES[id].tone">{{ TILES[id].text }}</Tile>
    </template>
  </Wall>
  <p>Order: {{ order.join(', ') }}</p>
</template>
