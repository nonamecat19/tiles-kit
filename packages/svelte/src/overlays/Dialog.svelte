<script lang="ts" module>
  import type { HTMLDialogAttributes } from 'svelte/elements';
  import type { DialogSubmitEvent } from '@tiles-kit/binding';
  import type { Scale, Tone } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface DialogApi {
    readonly element: HTMLDialogElement;
    isOpen(): boolean;
    close(value?: string): void;
  }

  export interface DialogProps extends Omit<HTMLDialogAttributes, 'open' | 'title'> {
    open?: boolean | undefined;
    onClose?: ((value: string) => void) | undefined;
    title?: Content | null | undefined;
    actions?: Content | null | undefined;
    tone?: Tone | undefined;
    scale?: Scale | undefined;
    side?: 'start' | 'end' | 'bottom' | undefined;
    closeLabel?: string | undefined;
    dismiss?: boolean | undefined;
    locked?: boolean | undefined;
    form?: boolean | undefined;
    onSubmit?: ((event: DialogSubmitEvent) => void) | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { createDialogControl } from '@tiles-kit/binding';
  import type { DialogApi as Api } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import { createTurn, follow } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';
  import { followStyle } from '../binding/style.svelte.js';
  import Glyph from '../controls/Glyph.svelte';
  import { giveClose } from './closer.js';
  import DialogClose from './DialogClose.svelte';

  let {
    open = $bindable(false),
    onClose,
    title,
    actions,
    tone = 'c',
    scale,
    side,
    closeLabel,
    dismiss,
    locked,
    form = true,
    onSubmit,
    style,
    children,
    ...rest
  }: DialogProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDialogElement>();
  let api: Api | null = null;
  const turn = createTurn();
  const expose = (made: Api) => {
    api = made;
    return () => {
      api = null;
    };
  };
  const control = createDialogControl(
    () => ({
      open,
      onClose(value) {
        open = false;
        onClose?.(value);
      },
      onSubmit,
      dismiss,
      locked,
      expose,
      mutable: true,
    }),
    turn.next,
  );
  giveClose(control.close);

  const first = untrack(() => style);
  followStyle(
    () => node,
    () => style,
  );
  follow(
    () => void [node, open, dismiss, locked, turn.now],
    () => control.sync(node, turn.now),
    control.destroy,
  );

  export const close = (value?: string): void => control.close(value);
  export const isOpen = (): boolean => api?.isOpen ?? false;
  const element = $derived(node as HTMLDialogElement);
  export { element };
</script>

{#snippet heading()}
  {#if title != null}<h2 data-part="title" id={`${uid}-title`}><Show content={title} /></h2>{/if}
{/snippet}

{#snippet inside()}
  {#if closeLabel === undefined}{@render heading()}{:else}<div data-part="head">
      {@render heading()}<DialogClose data-part="close" look="plain" scale="s" icon aria-label={closeLabel}>
        <Glyph name="clear" />
      </DialogClose>
    </div>{/if}{@render children?.()}{#if actions != null}<div data-part="actions"><Show content={actions} /></div>{/if}
{/snippet}

<dialog
  bind:this={node}
  style={first}
  {...merge({ 'aria-labelledby': title != null && !rest['aria-label'] ? `${uid}-title` : undefined }, rest, {
    'data-tk': 'dialog',
    'data-tone': tone,
    'data-scale': scale,
    'data-side': side,
  })}
>
  {#if form}
    <form method="dialog" data-part="panel">{@render inside()}</form>
  {:else}
    <div data-part="panel">{@render inside()}</div>
  {/if}
</dialog>
