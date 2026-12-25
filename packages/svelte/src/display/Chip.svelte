<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import Glyph from '../controls/Glyph.svelte';
  import type { ChipProps } from './chip.js';

  let { icon, tone, scale, pressed, onRemove, removeLabel, disabled, children, ...rest }: ChipProps = $props();
  const marks = $derived({ 'data-tk': 'chip', 'data-tone': tone, 'data-scale': scale });
</script>

{#snippet inside()}<Show content={icon} /><span data-part="label">{@render children()}</span>{/snippet}

{#if pressed !== undefined}<button {...merge({ type: 'button' }, rest, { disabled, 'aria-pressed': pressed }, marks)}>
    {@render inside()}
  </button>{:else}<span {...merge(rest, marks)}>
    {@render inside()}{#if onRemove}<button
        type="button"
        data-part="remove"
        aria-label={removeLabel}
        {disabled}
        onclick={onRemove}
      >
        <Glyph name="remove" />
      </button>{/if}
  </span>{/if}
