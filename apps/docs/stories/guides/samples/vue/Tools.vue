<script setup lang="ts">
import { ref } from 'vue';
import { Bars, Button, Card, Tabs, Tile, Wall } from '@tiles-kit/vue';
import type { WallApi } from '@tiles-kit/vue';

const wall = ref<WallApi | null>(null);
const opened = ref<string | null>(null);
const tab = ref('week');
const picked = ref('');

const TABS = [
  { id: 'week', label: 'Week' },
  { id: 'rules', label: 'Rules' },
];
const STEPS = [
  { label: 'Mon', value: 6200 },
  { label: 'Tue', value: 8100 },
];

async function print() {
  await wall.value?.settled();
  window.print();
}
</script>

<template>
  <Button @click="print">Print</Button>
  <Wall ref="wall" v-model:opened="opened">
    <Tile id="clock" :size="{ w: 4, h: 2, upTo: { 4: { w: 4, h: 3 } } }" :cut="{ br: { w: 1, h: 1 } }" tone="a">
      14:05
    </Tile>
    <Tile id="alarm" slot="clock" tone="b" aria-label="Expand the clock" @press="opened = 'clock'">+</Tile>
  </Wall>
  <Tabs v-model:selected="tab" label="Steps" :items="TABS">
    <template #panel-week>
      <Bars label="Steps" :data="STEPS" @select="(item) => (picked = item.label)" />
    </template>
    <template #panel-rules>
      <Card title="Rules">
        A step counts once.
        <template #actions><Button look="soft">Edit</Button></template>
      </Card>
    </template>
  </Tabs>
  <p>Picked: {{ picked }}</p>
</template>
