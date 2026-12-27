<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import type { ButtonLook } from '@tiles-kit/binding';

  export interface DialogCloseProps
    extends Omit<HTMLButtonAttributes, keyof ButtonLook | 'children' | 'value' | 'type'>, ButtonLook {
    value?: string | undefined;
    children?: Snippet | undefined;
  }
</script>

<script lang="ts">
  import Button from '../controls/Button.svelte';
  import { findClose } from './closer.js';

  let { value, onclick, look = 'line', ...rest }: DialogCloseProps = $props();

  const close = findClose();
  const click = (event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) => {
    onclick?.(event);
    if (!event.defaultPrevented) close?.(value);
  };
</script>

<Button {...rest} {look} onclick={click} />
