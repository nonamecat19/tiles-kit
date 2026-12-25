<script lang="ts" module>
  import { createTurn } from '../binding/control.svelte.js';

  const answered = createTurn();
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { merge } from '../binding/attributes.js';
  import { follow } from '../binding/control.svelte.js';
  import { onReset } from '../binding/reset.svelte.js';
  import { findInvalid } from './invalid.js';
  import Row from './Row.svelte';
  import type { RadioProps } from './toggle.js';

  let {
    group = $bindable(),
    checked,
    defaultChecked,
    value,
    onchange,
    scale,
    hint,
    children,
    'aria-invalid': invalid,
    ...rest
  }: RadioProps = $props();

  let node = $state.raw<HTMLInputElement>();
  const turn = createTurn();
  const around = findInvalid();
  const isOn = $derived(checked ?? (group === undefined ? undefined : group === value));
  const first = untrack(() => isOn ?? defaultChecked ?? undefined);

  const change = (event: Event & { currentTarget: EventTarget & HTMLInputElement }) => {
    const isGiven = checked != null;
    if (!isGiven) group = value;
    onchange?.(event);
    if (isGiven) answered.next();
    else turn.next();
  };
  onReset(
    () => node?.form,
    () => {
      if (checked != null) return turn.next();
      if (node!.checked) group = value;
      else if (group === value) group = undefined;
    },
  );
  follow(
    () => void [isOn, turn.now, answered.now],
    () => {
      if (isOn !== undefined) node!.checked = isOn;
    },
  );
</script>

<Row text={children} {hint} {scale}>
  <input
    bind:this={node}
    {...merge(rest, {
      value,
      defaultChecked: first,
      'aria-invalid': invalid ?? (around?.() || undefined),
      'data-tk': 'radio',
      'data-scale': scale,
    })}
    type="radio"
    onchange={change}
  />
</Row>
