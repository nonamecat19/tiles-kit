<script lang="ts">
  import { Button } from '../../src/index';

  let count = $state(0);
  let busy = $state(false);
</script>

<Button look="hot" tone="b" pressed={false} onclick={() => count++}>Count {count}</Button>
<Button kind="error" tone="b" type="submit" {busy} onclick={() => (busy = true)}>Send</Button>
<Button href="#help" icon>Help</Button>
