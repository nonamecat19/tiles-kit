<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import { createTurn } from '../binding/control.svelte.js';
  import Row from './Row.svelte';
  import type { SwitchProps } from './toggle.js';

  let { checked = $bindable(), defaultChecked, scale, hint, children, ...rest }: SwitchProps = $props();

  const turn = createTurn();
  const read = () => {
    void turn.now;
    return checked === undefined ? defaultChecked : checked;
  };
  const write = (next: boolean | null | undefined) => {
    checked = next;
    turn.next();
  };
</script>

<Row text={children} {hint} {scale} last>
  <input
    {...merge(rest, { defaultChecked, role: 'switch', 'data-tk': 'switch', 'data-scale': scale })}
    type="checkbox"
    bind:checked={read, write}
  />
</Row>
