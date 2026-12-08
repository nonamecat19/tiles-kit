<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { wall } from '@tiles-kit/core';

const props = defineProps({ options: { type: Object, default: () => ({}) }, editing: Boolean });
const emit = defineEmits(['order']);
const node = ref(null);
let stage = null;

async function onOrder(event) {
  event.preventDefault();
  const active = document.activeElement;
  emit('order', event.detail.order);
  await nextTick();
  if (node.value?.contains(active)) active.focus({ preventScroll: true });
}

onMounted(() => {
  stage = wall(node.value, props.options);
  stage.edit(props.editing);
});
watch(
  () => props.options,
  (next, before) => {
    const dropped = Object.fromEntries(Object.keys(before).map((key) => [key, undefined]));
    stage?.set({ ...dropped, ...next });
  },
);
watch(
  () => props.editing,
  (on) => stage?.edit(on),
);
onBeforeUnmount(() => stage?.destroy());
</script>

<template>
  <div ref="node" data-wall @tk-order="onOrder"><slot /></div>
</template>
