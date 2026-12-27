<script lang="ts" module>
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Scale, TagsWords } from '@tiles-kit/components';

  export interface TagsProps extends Omit<HTMLInputAttributes, 'children' | 'type' | 'value' | 'defaultValue'> {
    value?: readonly string[] | undefined;
    defaultValue?: readonly string[] | undefined;
    onValueChange?: ((values: string[]) => void) | undefined;
    duplicates?: boolean | undefined;
    words?: Partial<TagsWords> | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { createTagsControl } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import { follow, touch } from '../binding/control.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    duplicates,
    words,
    scale,
    id,
    'aria-describedby': describing,
    class: name,
    style,
    ...rest
  }: TagsProps = $props();

  let node = $state.raw<HTMLDivElement>();
  const kind = $derived(String(rest.required));
  const ids = useIds(
    () => id,
    () => describing,
  );
  const read = () => ({
    value,
    defaultValue,
    onValueChange(next: string[]) {
      value = next;
      onValueChange?.([...next]);
    },
    duplicates,
    words,
    rebuild: kind,
    mutable: true,
  });
  const control = createTagsControl(read);
  follow(
    () => {
      void node;
      touch(read());
    },
    () => control.sync(node),
    control.destroy,
  );
</script>

{#key kind}<div bind:this={node} data-tk="tags" data-part="box" data-scale={scale} class={name} {style}>
    <input
      {...merge({ autocomplete: 'off' }, rest, ids.marks, { 'data-tk': 'input', 'data-scale': scale })}
      type="text"
      defaultValue={control.first.join(', ')}
    />
  </div>{/key}
