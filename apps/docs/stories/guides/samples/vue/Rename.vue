<script setup lang="ts">
import { ref } from 'vue';
import { Button, Dialog, DialogClose, Field, Input, Menu, MenuItem, Tooltip, useNotifications } from '@tiles-kit/vue';

const name = defineModel<string>({ required: true });
const draft = ref('');
const open = ref(false);
const { show } = useNotifications();

function ask() {
  draft.value = name.value;
  open.value = true;
}
function save() {
  name.value = draft.value;
  show({ title: 'Wall renamed', text: draft.value, kind: 'done' });
}
</script>

<template>
  <Menu>
    <template #trigger><Button>Wall</Button></template>
    <MenuItem @click="ask">Rename</MenuItem>
  </Menu>
  <Tooltip text="Everyone with the link sees it"><Button look="soft">Share</Button></Tooltip>
  <Dialog v-model:open="open" title="Name this wall" @submit="save">
    <Field label="Wall name" hint="Up to 40 characters">
      <Input v-model="draft" required maxlength="40" autocomplete="off" />
    </Field>
    <template #actions>
      <DialogClose>Cancel</DialogClose>
      <Button type="submit">Save</Button>
    </template>
  </Dialog>
</template>
