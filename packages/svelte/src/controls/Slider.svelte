<script lang="ts" module>
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';

  export interface SliderProps extends Omit<
    HTMLInputAttributes,
    'children' | 'type' | 'list' | 'value' | 'defaultValue' | 'min' | 'max'
  > {
    value?: number | undefined;
    defaultValue?: number | undefined;
    min?: number | undefined;
    max?: number | undefined;
    scale?: Scale | undefined;
    format?: ((value: number) => string) | undefined;
    marks?: readonly { value: number; label?: string | undefined }[] | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { slider, sliderView } from '@tiles-kit/components';
  import type { SliderOptions } from '@tiles-kit/components';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { createTurn, useWidget } from '../binding/control.svelte.js';
  import { onReset } from '../binding/reset.svelte.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    min = 0,
    max = 100,
    scale,
    format,
    marks,
    id,
    'aria-describedby': describing,
    style,
    ...rest
  }: SliderProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLInputElement>();
  const turn = createTurn();
  const start = untrack(() => value ?? defaultValue);
  const read = () => (value === undefined ? defaultValue : value);
  const settle = (wanted: number | '') => {
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min, max, step: rest.step ?? '', value: wanted });
    return input.valueAsNumber;
  };
  const write = (next: number | null | undefined) => {
    const isEcho = !untrack(() => node) && value !== undefined && next === settle(value);
    if (!isEcho) value = next ?? settle('');
  };
  const ids = useIds(
    () => id,
    () => describing,
  );
  const view = $derived(sliderView({ value: value ?? defaultValue ?? min + (max - min) / 2, min, max, format }));
  const list = $derived(marks ? `${ids.id ?? uid}-marks` : undefined);
  const first = untrack(() => joinStyle({ '--_v': view.share }, style));
  followStyle(
    () => node,
    () => style,
  );

  onReset(() => node?.form, turn.next);

  useWidget(
    () => node,
    (el, options: SliderOptions) => slider(el, options),
    () => ({ format }),
    {
      track: () => void [value, min, max, rest.step, turn.now, ids.id, marks?.map((mark) => mark.value)],
      synced(made) {
        if (value !== undefined && node!.valueAsNumber !== value) node!.value = String(value);
        made.refresh();
      },
    },
  );
</script>

{#if ids.inField}<output data-part="value" for={ids.id}>{view.text}</output>{/if}<input
  bind:this={node}
  bind:value={read, write}
  style={first}
  {...merge(rest, ids.marks, { min, max, defaultValue: start, list, 'data-tk': 'slider', 'data-scale': scale })}
  type="range"
/>{#if marks}<datalist id={list}>
    {#each marks as mark (mark.value)}<option value={mark.value}>{mark.label}</option>{/each}
  </datalist>{/if}
