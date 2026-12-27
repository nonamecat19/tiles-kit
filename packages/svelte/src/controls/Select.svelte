<script lang="ts" module>
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import type { Scale, Tone } from '@tiles-kit/components';

  export interface SelectProps extends HTMLSelectAttributes {
    tone?: Tone | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import { merge } from '../binding/attributes.js';
  import { createTurn } from '../binding/control.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    tone,
    scale,
    id,
    'aria-describedby': describing,
    children,
    ...rest
  }: SelectProps = $props();

  const turn = createTurn();
  const read = () => {
    void turn.now;
    return value === undefined ? defaultValue : value;
  };
  const write = (next: typeof value) => {
    value = next;
    void tick().then(turn.next);
  };
  const ids = useIds(
    () => id,
    () => describing,
  );
</script>

<select
  bind:value={read, write}
  {...merge(rest, ids.marks, { defaultValue, 'data-tk': 'select', 'data-tone': tone, 'data-scale': scale })}
>
  {@render children?.()}
</select>
