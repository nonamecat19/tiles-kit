<script lang="ts">
  import { Button, useNotifications } from '../../src/index';
  import { log } from './scene.svelte';

  let { name, early = false }: { name: string; early?: boolean } = $props();
  const { show } = useNotifications();
  $effect(() => {
    if (!early) return;
    const one = show({ title: `early ${name}`, duration: 0 });
    return () => one.close();
  });
</script>

<Button onclick={() => show({ title: name, duration: 0, onClose: (why) => log(`${name} ${why}`) })}>{name}</Button>
