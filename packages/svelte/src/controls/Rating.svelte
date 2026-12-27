<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';

  export interface RatingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    value?: number | undefined;
    defaultValue?: number | undefined;
    onValueChange?: ((value: number) => void) | undefined;
    max?: number | undefined;
    name?: string | undefined;
    empty?: string | undefined;
    words?: ((value: number, max: number) => string) | undefined;
    readOnly?: boolean | undefined;
    required?: boolean | undefined;
    disabled?: boolean | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { ratingWords } from '@tiles-kit/binding';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { createTurn, follow } from '../binding/control.svelte.js';
  import { onReset } from '../binding/reset.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue = 0,
    onValueChange,
    max = 5,
    name,
    empty,
    words = ratingWords,
    readOnly = false,
    required,
    disabled,
    scale,
    id,
    'aria-describedby': describing,
    style,
    ...rest
  }: RatingProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDivElement>();
  const turn = createTurn();
  const ids = useIds(
    () => id,
    () => describing,
  );
  const start = untrack(() => defaultValue);
  const first = untrack(() => value ?? defaultValue);
  const steps = $derived(Array.from({ length: max }, (_, i) => i + 1));
  const stars = $derived([
    ...(empty === undefined ? [] : [{ step: 0, text: empty }]),
    ...steps.map((step) => ({ step, text: words(step, max) })),
  ]);
  const now = $derived(value ?? start);
  const inputs = () => [...(node?.querySelectorAll<HTMLInputElement>(':scope>input') ?? [])];

  const pick = (step: number) => {
    value = step;
    onValueChange?.(step);
    turn.next();
  };
  onReset(
    () => inputs()[0]?.form,
    () => pick(Number(inputs().find((input) => input.checked)?.value ?? 0)),
  );
  follow(
    () => void [value, turn.now, stars, readOnly],
    () => {
      if (value === undefined) return;
      for (const input of inputs()) input.checked = Number(input.value) === value;
    },
  );
</script>

{#if readOnly}
  <div
    {...merge({ 'aria-label': words(now, max) }, rest, ids.marks)}
    style={joinStyle({ '--tk-rating': now }, style)}
    role="img"
    data-tk="rating"
    data-scale={scale}
  >
    {#each steps as step (step)}<span data-part="star"></span>{/each}
  </div>
{:else}
  <div
    bind:this={node}
    {...merge({ 'aria-label': ids.label }, rest, ids.marks)}
    {style}
    role="radiogroup"
    data-tk="rating"
    data-scale={scale}
  >
    {#each stars as { step, text } (step)}<input
        {...merge({
          'data-part': step ? undefined : 'none',
          name: name ?? uid,
          value: step,
          'aria-label': text,
          required,
          disabled,
          defaultChecked: step === first,
        })}
        type="radio"
        onchange={() => pick(step)}
      />{/each}
  </div>
{/if}
