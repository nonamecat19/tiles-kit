<script lang="ts">
  import { masonry } from '@tiles-kit/themes';
  import { Notifications, Theme } from '@tiles-kit/svelte';
  import Board from './Board.svelte';
  import Order from './Order.svelte';
  import Rename from './Rename.svelte';

  let name = $state('Kitchen');
</script>

<Theme theme={masonry} mode="light" page style="box-sizing: border-box; padding: 24px">
  <Notifications>
    <h1>{name}</h1>
    <Rename bind:name />
    <Board />
    <Order />
  </Notifications>
</Theme>
