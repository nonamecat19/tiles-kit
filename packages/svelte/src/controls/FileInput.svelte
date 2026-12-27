<script lang="ts" module>
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';

  export interface FileInputProps extends Omit<
    HTMLInputAttributes,
    'children' | 'type' | 'value' | 'defaultValue' | 'files'
  > {
    files?: FileList | null | undefined;
    look?: 'drop' | undefined;
    scale?: Scale | undefined;
    format?: ((file: File) => string) | undefined;
  }
</script>

<script lang="ts">
  import { file } from '@tiles-kit/components';
  import type { FileOptions } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import { useIds } from './ids.svelte.js';

  let {
    files = $bindable(),
    look,
    scale,
    format,
    id,
    'aria-describedby': describing,
    ...rest
  }: FileInputProps = $props();

  let node = $state.raw<HTMLInputElement>();
  const ids = useIds(
    () => id,
    () => describing,
  );
  useWidget(
    () => node,
    (el, options: FileOptions) => file(el, options),
    () => ({ name: format }),
    { track: () => void files, synced: (made) => void made.refresh() },
  );
</script>

<input
  bind:this={node}
  bind:files
  {...merge(rest, ids.marks, { 'data-tk': 'file', 'data-look': look, 'data-scale': scale })}
  type="file"
/>
