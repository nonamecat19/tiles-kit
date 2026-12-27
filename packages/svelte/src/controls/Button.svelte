<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
  import type { ButtonLook } from '@tiles-kit/binding';

  interface Shared extends ButtonLook {
    children?: Snippet | undefined;
  }
  export type ButtonProps = Shared &
    (
      | ({ href?: undefined } & Omit<HTMLButtonAttributes, keyof Shared>)
      | ({ href: string } & Omit<HTMLAnchorAttributes, keyof Shared | 'href'>)
    );
</script>

<script lang="ts">
  import { buttonMarks } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';

  let { look, kind, tone, scale, icon, busy, pressed, children, ...rest }: ButtonProps = $props();
  const tag = $derived(rest.href === undefined ? 'button' : 'a');
</script>

<svelte:element
  this={tag}
  {...merge(
    { 'aria-busy': busy || undefined, 'aria-pressed': pressed, type: tag === 'button' ? 'button' : undefined },
    rest,
    buttonMarks({ look, kind, tone, scale, icon }),
  )}
>
  {@render children?.()}
</svelte:element>
