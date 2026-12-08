<script setup>
import { computed, ref } from 'vue';
import '@tiles-kit/core/css';
import TilesKitWall from './TilesKitWall.vue';

const TILES = {
  clock: { size: '3x2', text: '14:05' },
  mail: { size: '2x1', text: '7 messages' },
  map: { size: '1x1', text: 'Map' },
  tasks: { size: '2x1', text: '4 tasks' },
};

const order = ref(Object.keys(TILES));
const editing = ref(true);
const gap = ref(12);
const options = computed(() => ({ cols: 6, gap: gap.value }));
</script>

<template>
  <label><input v-model="editing" type="checkbox" /> Editing</label>
  <label>Gap <input v-model.number="gap" type="range" min="0" max="32" /></label>
  <TilesKitWall :options="options" :editing="editing" @order="order = $event">
    <div v-for="id in order" :key="id" :data-tile="id" :data-size="TILES[id].size">
      <div data-in>{{ TILES[id].text }}</div>
    </div>
  </TilesKitWall>
</template>

<style>
[data-wall] {
  --tk-body: #b9c6bf;
  --tk-ink: #10201a;
}
</style>
