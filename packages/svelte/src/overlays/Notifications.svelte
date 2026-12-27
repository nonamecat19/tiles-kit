<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { NotifyInput } from '@tiles-kit/binding';

  export interface NotificationsProps extends NotifyInput {
    children?: Snippet | undefined;
  }
</script>

<script lang="ts">
  import { createNotifyControl } from '@tiles-kit/binding';
  import { follow, touch } from '../binding/control.svelte.js';
  import { giveNotify } from './notifications.js';

  let { children, ...input }: NotificationsProps = $props();

  let node: HTMLSpanElement | undefined;
  const control = createNotifyControl(
    () => node,
    () => input,
  );
  giveNotify(control.notify);
  follow(() => touch(input), control.sync, control.destroy);
</script>

<span bind:this={node} hidden></span>{@render children?.()}
