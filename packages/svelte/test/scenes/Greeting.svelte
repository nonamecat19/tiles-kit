<script lang="ts">
  import { Button, useNotifications } from '../../src/index';
  import { log } from './scene.svelte';

  const { show } = useNotifications();
  $effect(() => {
    const one = show({ title: 'Hello', duration: 60000 });
    return () => one.close();
  });
</script>

<Button
  id="notify"
  onclick={() =>
    show({ title: 'Saved', text: '<b>not html</b>', actions: [{ text: 'Undo', onClick: () => log('undo') }] })}
>
  Notify
</Button>
