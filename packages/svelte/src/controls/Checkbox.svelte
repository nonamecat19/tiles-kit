<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import { createTurn } from '../binding/control.svelte.js';
  import { findInvalid } from './invalid.js';
  import Row from './Row.svelte';
  import type { CheckboxProps } from './toggle.js';

  let {
    checked = $bindable(),
    defaultChecked,
    onchange,
    indeterminate = $bindable(false),
    scale,
    hint,
    children,
    'aria-invalid': invalid,
    ...rest
  }: CheckboxProps = $props();

  let node = $state.raw<HTMLInputElement>();
  const turn = createTurn();
  const around = findInvalid();
  const read = () => {
    void turn.now;
    return checked === undefined ? defaultChecked : checked;
  };
  const write = (next: boolean | null | undefined) => {
    checked = next;
    turn.next();
  };
  const change = (event: Event & { currentTarget: EventTarget & HTMLInputElement }) => {
    if (indeterminate) indeterminate = false;
    onchange?.(event);
  };
  $effect(() => {
    void read();
    node!.indeterminate = indeterminate;
  });
</script>

<Row text={children} {hint} {scale}>
  <input
    bind:this={node}
    {...merge(rest, {
      defaultChecked,
      'aria-invalid': invalid ?? (around?.() || undefined),
      'data-tk': 'checkbox',
      'data-scale': scale,
    })}
    type="checkbox"
    onchange={change}
    bind:checked={read, write}
  />
</Row>
