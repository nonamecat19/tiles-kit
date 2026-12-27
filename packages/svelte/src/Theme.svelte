<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ThemeDefinition } from '@tiles-kit/themes';

  export interface ThemeProps extends HTMLAttributes<HTMLDivElement> {
    theme: ThemeDefinition;
    mode?: 'light' | 'dark' | undefined;
    page?: boolean | undefined;
    nonce?: string | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { compileTheme } from '@tiles-kit/themes';
  import { applyTheme } from '@tiles-kit/themes/dom';
  import type { AppliedTheme } from '@tiles-kit/themes/dom';
  import { merge } from './binding/attributes.js';
  import { findPrinted, givePrinted, printStyles } from './theme.js';

  let { theme, mode = 'light', page = false, nonce, children, ...rest }: ThemeProps = $props();

  let node = $state.raw<HTMLDivElement>();
  let applied = $state.raw<AppliedTheme>();
  const compiled = $derived(compileTheme(theme));
  const around = findPrinted();
  givePrinted({ has: (id) => compiled.styles.some((style) => style.id === id) || Boolean(around?.has(id)) });
  const missing = $derived(applied ? [] : compiled.styles.filter(({ id }) => !around?.has(id)));

  $effect.pre(() => {
    const wanted = { theme, mode, page };
    untrack(() => applied?.set(wanted));
  });
  $effect(() =>
    untrack(() => {
      const made = applyTheme(node!, { theme, mode, page });
      applied = made;
      return () => made.destroy();
    }),
  );
</script>

<svelte:head>{@html printStyles(missing, nonce)}</svelte:head>

<div
  bind:this={node}
  {...merge(rest, { 'data-theme': compiled.scope, 'data-mode': mode, 'data-page': page ? '' : undefined })}
>
  {@render children?.()}
</div>
