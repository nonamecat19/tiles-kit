<script setup lang="ts">
import { ref } from 'vue';
import { masonry } from '@tiles-kit/themes';
import { Notifications, Theme } from '@tiles-kit/vue';
import Board from './Board.vue';
import Order from './Order.vue';
import Rename from './Rename.vue';

const name = ref('Kitchen');
</script>

<template>
  <Theme :theme="masonry" mode="light" page style="box-sizing: border-box; padding: 24px">
    <Notifications>
      <h1>{{ name }}</h1>
      <Rename v-model="name" />
      <Board />
      <Order />
    </Notifications>
  </Theme>
</template>
