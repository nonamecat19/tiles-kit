<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ProgressOptions, Scale, StatusKind } from '@tiles-kit/components';

  export interface RingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<ProgressOptions, 'value'> {
    value: number | null;
    label: string;
    kind?: StatusKind | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { progressLook } from '@tiles-kit/binding';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { createProgress } from './progress.js';

  let { value, max, label, format, locale, waiting, kind, scale, style, ...rest }: RingProps = $props();

  let node = $state.raw<HTMLDivElement>();
  const options = $derived({ value, max, format, locale, waiting });
  const first = untrack(() => {
    const look = progressLook(options);
    return { ...look, style: joinStyle({ '--tk-progress': look.share }, style) };
  });
  followStyle(
    () => node,
    () => style,
  );
  useWidget(
    () => node,
    createProgress,
    () => options,
  );
</script>

<div
  bind:this={node}
  style={first.style}
  {...merge(rest, {
    'data-tk': 'ring',
    'data-kind': kind,
    'data-scale': scale,
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': first.max,
    'aria-valuenow': first.value,
  })}
  role="progressbar"
>
  <span data-part="value">{first.text}</span>
</div>
