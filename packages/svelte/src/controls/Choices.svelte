<script lang="ts" module>
  import type { HTMLFieldsetAttributes } from 'svelte/elements';
  import type { Scale } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface ChoicesProps extends HTMLFieldsetAttributes {
    legend: Content;
    hideLegend?: boolean | undefined;
    look?: 'segments' | undefined;
    scale?: Scale | undefined;
    wide?: boolean | undefined;
    hint?: Content | null | undefined;
    error?: Content | null | undefined;
    message?: Content | null | undefined;
  }
</script>

<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import { giveInvalid } from './invalid.js';

  let {
    legend,
    hideLegend = false,
    look,
    scale,
    wide = false,
    hint,
    error,
    message,
    children,
    ...rest
  }: ChoicesProps = $props();

  const uid = $props.id();
  const said = $derived(error ?? message);
  const described = $derived(
    [hint != null && `${uid}-hint`, said != null && `${uid}-error`].filter(Boolean).join(' ') || undefined,
  );
  giveInvalid(() => error != null);
</script>

<fieldset {...merge({ 'aria-describedby': described }, rest)} data-tk="choices">
  <legend data-part={hideLegend ? 'say' : undefined}><Show content={legend} /></legend>
  {#if hint != null}<p data-part="hint" id={`${uid}-hint`}><Show content={hint} /></p>{/if}
  {#if look === 'segments'}
    <div data-part="segments" data-scale={scale} data-wide={wide ? '' : undefined}>{@render children?.()}</div>
  {:else}{@render children?.()}{/if}
  {#if said != null}<p data-part="error" id={`${uid}-error`}><Show content={said} /></p>{/if}
</fieldset>
