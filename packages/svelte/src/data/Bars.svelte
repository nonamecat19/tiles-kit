<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { BarsItem, BarsOptions, Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface BarsProps<T extends BarsItem = BarsItem>
    extends Omit<HTMLAttributes<HTMLElement>, 'children'>, Omit<BarsOptions<T>, 'data' | 'label'> {
    data: readonly T[];
    label: Content;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts" generics="T extends BarsItem = BarsItem">
  import { untrack } from 'svelte';
  import { barShares } from '@tiles-kit/binding';
  import { bars } from '@tiles-kit/components';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';

  let {
    data,
    label,
    look = 'columns',
    format,
    short,
    labels,
    min,
    max,
    highlight,
    grid,
    mark,
    empty,
    locale,
    onSelect,
    scale,
    ...rest
  }: BarsProps<T> = $props();

  let node = $state.raw<HTMLElement>();
  const first = untrack(() => {
    const shares = barShares(data, max);
    return data.map((item, i) => ({ label: item.label, value: item.value, share: shares[i] }));
  });
  useWidget(
    () => node,
    (el, options: BarsOptions<T>) => bars(el, options),
    () => ({ data, look, format, short, labels, min, max, highlight, grid, mark, empty, locale, onSelect }),
  );
</script>

<figure
  bind:this={node}
  {...merge(rest, { 'data-tk': 'bars', 'data-look': look === 'rows' ? 'rows' : undefined, 'data-scale': scale })}
>
  <figcaption><Show content={label} /></figcaption>
  <ul role="list" data-part="plot" style={joinStyle({ '--tk-n': first.length })}>
    {#each first as item, i (i)}<li data-part="bar" style={joinStyle({ '--tk-to': item.share })}>
        <span data-part="label">{item.label}</span>
        <span data-part="value">{item.value}</span>
      </li>{/each}
  </ul>
</figure>
