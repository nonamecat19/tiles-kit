<script lang="ts" module>
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Scale, Tone } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface InputProps extends Omit<HTMLInputAttributes, 'children'> {
    tone?: Tone | undefined;
    scale?: Scale | undefined;
    before?: Content | undefined;
    after?: Content | undefined;
    reveal?: Content | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import Button from './Button.svelte';
  import { useIds } from './ids.svelte.js';

  let {
    value = $bindable(),
    defaultValue,
    tone,
    scale,
    before,
    after,
    reveal,
    id,
    'aria-describedby': describing,
    ...rest
  }: InputProps = $props();

  const read = () => (value === undefined ? defaultValue : value);
  const write = (next: typeof value) => {
    value = next;
  };
  const ids = useIds(
    () => id,
    () => describing,
  );
</script>

{#snippet input()}
  <input
    bind:value={read, write}
    {...merge(rest, ids.marks, { defaultValue, 'data-tk': 'input', 'data-tone': tone, 'data-scale': scale })}
  />
{/snippet}

{#if before != null || after != null || reveal != null}
  <span data-part="box" data-scale={scale}>
    <Show content={before} />{@render input()}<Show content={after} />{#if reveal != null}<Button
        look="plain"
        data-part="reveal"
      >
        <Show content={reveal} />
      </Button>{/if}
  </span>
{:else}
  {@render input()}
{/if}
