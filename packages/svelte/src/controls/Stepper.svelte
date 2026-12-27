<script lang="ts" module>
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';

  export interface StepperProps extends Omit<
    HTMLInputAttributes,
    'children' | 'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step'
  > {
    value?: number | null | undefined;
    defaultValue?: number | undefined;
    onValueChange?: ((value: number | null) => void) | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | 'any' | undefined;
    scale?: Scale | undefined;
    words?: { less?: string | undefined; more?: string | undefined } | undefined;
  }
</script>

<script lang="ts">
  import { stepper } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import Button from './Button.svelte';
  import Glyph from './Glyph.svelte';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    oninput,
    scale,
    words,
    id,
    'aria-describedby': describing,
    class: name,
    style,
    ...rest
  }: StepperProps = $props();

  let node = $state.raw<HTMLSpanElement>();
  const read = () => (value === undefined ? defaultValue : value);
  const write = (next: typeof value) => {
    value = next;
  };
  const ids = useIds(
    () => id,
    () => describing,
  );
  useWidget(
    () => node,
    (el, options: object) => stepper(el, options),
    () => ({}),
  );

  const change = (event: Event & { currentTarget: EventTarget & HTMLInputElement }) => {
    const next = event.currentTarget.valueAsNumber;
    oninput?.(event);
    onValueChange?.(Number.isNaN(next) ? null : next);
  };
</script>

<span bind:this={node} data-tk="stepper" data-part="box" data-scale={scale} class={name} {style}>
  <Button data-part="less" look="plain" icon tabindex={-1} aria-label={words?.less ?? 'Decrease'}>
    <Glyph name="less" />
  </Button><input
    bind:value={read, write}
    {...merge(rest, ids.marks, { defaultValue, 'data-tk': 'input', 'data-scale': scale })}
    oninput={change}
    type="number"
  /><Button data-part="more" look="plain" icon tabindex={-1} aria-label={words?.more ?? 'Increase'}>
    <Glyph name="more" />
  </Button>
</span>
