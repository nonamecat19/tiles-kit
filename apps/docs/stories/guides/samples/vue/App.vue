<script setup>
import { computed, ref } from 'vue';
import TileKitWall from './TileKitWall.vue';

const TILES = {
  clock: { w: 3, h: 2, tone: 'a', text: '14:05' },
  mail: { w: 2, h: 1, tone: 'b', text: '7 messages' },
  map: { w: 1, h: 1, tone: 'c', text: 'Map' },
  tasks: { w: 2, h: 1, tone: 'd', text: '4 tasks' },
};

const order = ref(Object.keys(TILES));
const editing = ref(true);
const gap = ref(12);
const options = computed(() => ({
  gap: gap.value,
  tiles: { clock: { size: { w: 3, h: 2, upTo: { 4: { w: 4, h: 2 } } } } },
}));
</script>

<template>
  <label><input v-model="editing" type="checkbox" /> Editing</label>
  <label>Gap <input v-model.number="gap" type="range" min="0" max="32" /></label>
  <TileKitWall :options="options" :editing="editing" @order="order = $event">
    <div
      v-for="id in order"
      :key="id"
      :data-tile="id"
      :data-w="TILES[id].w"
      :data-h="TILES[id].h"
      :data-tone="TILES[id].tone"
    >
      <div data-in>{{ TILES[id].text }}</div>
    </div>
  </TileKitWall>
</template>
