<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface TabItem<Id extends string = string> {
    id: Id;
    label: Content;
    content: Content;
    disabled?: boolean | undefined;
  }

  export interface TabsProps<Id extends string = string> extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    items: readonly TabItem<Id>[];
    label: string;
    selected?: NoInfer<Id> | undefined;
    defaultSelected?: NoInfer<Id> | undefined;
    onSelectedChange?: ((id: Id) => void) | undefined;
    manual?: boolean | undefined;
    vertical?: boolean | undefined;
    look?: 'line' | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts" generics="Id extends string = string">
  import { createTabsControl } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import { follow } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';

  let {
    items,
    label,
    selected = $bindable(),
    defaultSelected,
    onSelectedChange,
    manual,
    vertical = false,
    look,
    scale,
    ...rest
  }: TabsProps<Id> = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDivElement>();
  const control = createTabsControl<Id>(uid, () => ({
    items,
    selected,
    defaultSelected,
    onSelectedChange(id) {
      selected = id;
      onSelectedChange?.(id);
    },
    manual,
    vertical,
  }));
  const { first, panel } = control;
  follow(
    () => void [node, items.map((item) => [item.id, item.disabled]), selected, manual, vertical],
    () => control.sync(node),
    control.destroy,
  );
</script>

<div
  bind:this={node}
  {...merge(rest, {
    'data-tk': 'tabs',
    'data-look': look,
    'data-scale': scale,
    'data-vertical': vertical ? '' : undefined,
  })}
>
  <div data-part="list" aria-label={label}>
    {#each items as item (item.id)}<button
        type="button"
        data-part="tab"
        aria-controls={panel(item.id)}
        disabled={item.disabled}
      >
        <Show content={item.label} />
      </button>{/each}
  </div>
  {#each items as item (item.id)}
    <div data-part="panel" id={panel(item.id)} hidden={item.id !== first}><Show content={item.content} /></div>
  {/each}
</div>
