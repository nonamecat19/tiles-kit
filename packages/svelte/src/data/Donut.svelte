<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { DonutItem, DonutOptions, Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface DonutProps<T extends DonutItem = DonutItem>
    extends Omit<HTMLAttributes<HTMLElement>, 'children'>, Omit<DonutOptions<T>, 'data' | 'label'> {
    data: readonly T[];
    label: Content;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts" generics="T extends DonutItem = DonutItem">
  import { untrack } from 'svelte';
  import { donut, donutView } from '@tiles-kit/components';
  import { joinStyle, merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';

  let {
    data,
    label,
    look = 'ring',
    format,
    locale,
    empty,
    center,
    legend = true,
    selected = $bindable(),
    onSelect,
    scale,
    ...rest
  }: DonutProps<T> = $props();

  let node = $state.raw<HTMLElement>();
  const first = untrack(() => {
    const view = donutView({ data, look, format, locale: locale ?? 'en', empty, selected });
    return {
      rows: view.rows,
      isEmpty: !(view.total > 0),
      center: look === 'ring' && center ? { value: center.value, label: center.label } : null,
      none: empty ?? 'No data',
      selected,
    };
  });
  const pick = $derived.by((): DonutOptions<T>['onSelect'] => {
    if (!onSelect) return undefined;
    return (item, index) => {
      selected = index;
      onSelect(item, index);
    };
  });
  useWidget(
    () => node,
    (el, options: DonutOptions<T>) => donut(el, options),
    () => ({ data, look, format, locale, empty, center: center ?? null, legend, selected, onSelect: pick }),
  );
</script>

<figure
  bind:this={node}
  {...merge(rest, {
    'data-tk': 'donut',
    'data-look': look === 'pie' ? 'pie' : undefined,
    'data-legend': legend ? undefined : 'off',
    'data-scale': scale,
  })}
>
  <figcaption><Show content={label} /></figcaption>
  <div data-part="plot">
    <div data-part="disc" data-empty={first.isEmpty ? '' : undefined}>
      {#each first.rows as row, i (i)}{#if row.fill || row.edge}<span
            data-part="arc"
            data-slot={row.slot}
            data-tone={row.tone}
            style={joinStyle({ '--tk-fill': row.fill || undefined, '--tk-edge': row.edge })}
          ></span>{/if}{/each}{#if first.isEmpty}<div data-part="none">{first.none}</div>{:else if first.center}<div
          data-part="center"
        >
          {#if first.center.value}<span
              data-part="value"
              style={joinStyle({ '--tk-n': [...first.center.value].length })}
            >
              {first.center.value}
            </span>{/if}{' '}{#if first.center.label}<span data-part="label">{first.center.label}</span>{/if}
        </div>{/if}
    </div>
    <ul role="list" data-part="legend">
      {#each first.rows as row, i (i)}<li
          data-part="item"
          data-selected={i === first.selected ? '' : undefined}
          data-empty={row.to > row.from ? undefined : ''}
        >
          <span data-part="swatch" data-slot={row.slot} data-tone={row.tone}></span><span data-part="label">
            {row.label}
          </span>
          <span data-part="value">{row.text}</span>
          <span data-part="share">{row.percent}</span>
        </li>{/each}
    </ul>
  </div>
</figure>
