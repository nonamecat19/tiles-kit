<script lang="ts">
  import { masonry } from '@tiles-kit/themes';
  import { Notifications, Theme } from '../../src/index';
  import Data from './Data.svelte';
  import Dialogs from './Dialogs.svelte';
  import Form from './Form.svelte';
  import Greeting from './Greeting.svelte';
  import Walls from './Walls.svelte';
</script>

<Theme theme={masonry} style="min-height:800px;padding:20px">
  <Notifications>
    <Walls />
    <Form />
    <Dialogs />
    <Data />
    <Greeting />
  </Notifications>
</Theme>
