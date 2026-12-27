<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Button, Checkbox, Choices, Field, Input, Range, Select, Stepper, Tags } from '@tiles-kit/vue';
import type { FieldControl, RangeValue } from '@tiles-kit/vue';

const TAKEN = ['Ann'];

const form = reactive({
  name: '',
  room: 'hall',
  guests: 2 as number | null,
  pay: [20, 80] as RangeValue,
  tags: ['window'] as string[],
  extras: ['tea'] as string[],
});
const taken = ref<string | null>(null);
const sent = ref('');

const seats = ({ validity }: FieldControl) => (validity.rangeOverflow ? 'The room has 6 seats' : '');

function send() {
  taken.value = TAKEN.includes(form.name) ? 'This name is taken' : null;
  if (!taken.value) sent.value = JSON.stringify(form);
}
</script>

<template>
  <form @submit.prevent="send">
    <Field label="Name" hint="As in the passport" :error="taken">
      <Input v-model.trim="form.name" required />
    </Field>
    <Field label="Room">
      <Select v-model="form.room">
        <option value="hall">Hall</option>
        <option value="attic">Attic</option>
      </Select>
    </Field>
    <Field label="Guests" :message="seats">
      <Stepper v-model="form.guests" :min="1" :max="6" />
    </Field>
    <Field label="Price"><Range v-model="form.pay" :gap="10" /></Field>
    <Field label="Tags"><Tags v-model="form.tags" /></Field>
    <Choices legend="Extras">
      <Checkbox v-model="form.extras" value="tea">Tea</Checkbox>
      <Checkbox v-model="form.extras" value="lunch">Lunch</Checkbox>
    </Choices>
    <Button type="submit">Book</Button>
    <output>{{ sent }}</output>
  </form>
</template>
