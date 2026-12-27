<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { RangeOptions, Scale } from '@tiles-kit/components';

  export type RangeValue = readonly [low: number, high: number];

  export interface RangeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, RangeOptions {
    value?: RangeValue | undefined;
    defaultValue?: RangeValue | undefined;
    onValueChange?: ((value: [low: number, high: number]) => void) | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | 'any' | undefined;
    name?: string | readonly [low: string, high: string] | undefined;
    labels?: readonly [low: string, high: string] | undefined;
    disabled?: boolean | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { range, rangeView } from '@tiles-kit/components';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { createTurn, useWidget } from '../binding/control.svelte.js';
  import { onReset } from '../binding/reset.svelte.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    min = 0,
    max = 100,
    step,
    gap,
    format,
    text,
    name,
    labels = ['From', 'To'],
    disabled,
    scale,
    id,
    'aria-describedby': describing,
    style,
    ...rest
  }: RangeProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDivElement>();
  const inputs = $state<(HTMLInputElement | undefined)[]>([]);
  const turn = createTurn();
  const ids = useIds(
    () => id,
    () => describing,
  );
  const base = $derived(ids.id ?? uid);
  const start = untrack((): RangeValue => defaultValue ?? [min, max]);
  const view = $derived(rangeView({ value: value ?? start, min, max, format, text }));
  const names = $derived(typeof name === 'string' ? [name, name] : name);
  const first = untrack(() => ({
    value: value ? ([...value] as const) : start,
    shares: view.shares,
    style: joinStyle({ '--_lo': Math.min(...view.shares), '--_hi': Math.max(...view.shares) }, style),
  }));
  followStyle(
    () => node,
    () => style,
  );

  const read = () => inputs.map((input) => input!.valueAsNumber) as [number, number];
  const change = () => {
    const next = read();
    value = next;
    onValueChange?.([...next]);
    turn.next();
  };
  onReset(() => inputs[0]?.form, change);

  useWidget(
    () => node,
    (el, options: RangeOptions) => range(el, options),
    () => ({ gap, format, text }),
    {
      track: () => void [value?.[0], value?.[1], min, max, step, turn.now],
      synced(made) {
        inputs.forEach((input, i) => {
          const wanted = value?.[i];
          if (input && wanted !== undefined && input.valueAsNumber !== wanted) input.value = String(wanted);
        });
        made.refresh();
      },
    },
  );
</script>

{#if ids.inField}<output data-part="value" for={`${base} ${base}-to`}>{view.text}</output>{/if}
<div
  bind:this={node}
  style={first.style}
  {...merge({ role: 'group', 'aria-label': ids.label, 'aria-describedby': ids.described }, rest)}
  data-tk="range"
>
  {#each [0, 1] as const as i (i)}<input
      bind:this={inputs[i]}
      style={joinStyle({ '--_v': first.shares[i] })}
      {...merge({
        id: i ? `${base}-to` : base,
        'aria-label': labels[i],
        'aria-valuetext': format ? view.texts[i] : undefined,
        name: names?.[i],
        min,
        max,
        step,
        disabled,
        defaultValue: first.value[i],
        'data-tk': 'slider',
        'data-scale': scale,
      })}
      type="range"
      oninput={change}
    />{/each}
</div>
