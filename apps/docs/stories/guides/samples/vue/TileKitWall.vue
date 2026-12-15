<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { WALL_OPTIONS, wall } from '@tile-kit/core';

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

const all = (options) => Object.fromEntries(WALL_OPTIONS.map((name) => [name, options[name]]));
onMounted(() => {
  stage = wall(node.value, all(props.options));
  stage.edit(props.editing);
});
watch(
  () => props.options,
  (next) => stage?.set(all(next)),
  { deep: true, flush: 'post' },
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
