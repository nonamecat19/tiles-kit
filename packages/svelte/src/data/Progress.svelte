<script lang="ts" module>
  import type { HTMLProgressAttributes } from 'svelte/elements';
  import type { ProgressOptions, Scale, StatusKind } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface ProgressProps
    extends Omit<HTMLProgressAttributes, 'value' | 'max' | 'children'>, Omit<ProgressOptions, 'value'> {
    value: number | null;
    label: Content;
    kind?: StatusKind | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { progressLook } from '@tiles-kit/binding';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';
  import { followStyle } from '../binding/style.svelte.js';
  import { createProgress } from './progress.js';

  let { value, max, label, format, locale, waiting, kind, scale, id, style, ...rest }: ProgressProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLProgressElement>();
  const options = $derived({ value, max, format, locale, waiting });
  const first = untrack(() => ({ ...progressLook(options), style: joinStyle({}, style) }));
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

<div data-tk="measure">
  <label for={id ?? uid}><Show content={label} /></label><span data-part="value">{first.text}</span><progress
    bind:this={node}
    style={first.style}
    {...merge(rest, {
      id: id ?? uid,
      'data-tk': 'progress',
      'data-kind': kind,
      'data-scale': scale,
      max: first.max,
      value: first.value,
    })}
  ></progress>
</div>
