<script lang="ts" module>
  import type { Content } from '../binding/content.js';
  import type { DialogProps } from './Dialog.svelte';

  export interface ConfirmProps extends Omit<
    DialogProps,
    'onClose' | 'onSubmit' | 'actions' | 'dismiss' | 'locked' | 'form' | 'side' | 'closeLabel' | 'title'
  > {
    title: Content;
    onConfirm: () => void;
    onCancel?: (() => void) | undefined;
    confirmLabel?: Content | undefined;
    cancelLabel?: Content | undefined;
    danger?: boolean | undefined;
    busy?: boolean | undefined;
  }
</script>

<script lang="ts">
  import Show from '../binding/Show.svelte';
  import Button from '../controls/Button.svelte';
  import Glyph from '../controls/Glyph.svelte';
  import Dialog from './Dialog.svelte';
  import DialogClose from './DialogClose.svelte';

  let {
    open = $bindable(false),
    onConfirm,
    onCancel,
    confirmLabel = 'OK',
    cancelLabel = 'Cancel',
    danger = false,
    busy = false,
    scale = 's',
    children,
    ...rest
  }: ConfirmProps = $props();

  const uid = $props.id();
</script>

<Dialog
  role="alertdialog"
  aria-describedby={children ? uid : undefined}
  {...rest}
  bind:open
  {scale}
  form={false}
  dismiss={false}
  locked={busy}
  onClose={() => onCancel?.()}
>
  {#snippet actions()}
    <DialogClose aria-disabled={busy || undefined} onclick={(event) => busy && event.preventDefault()}>
      <Show content={cancelLabel} />
    </DialogClose><Button kind={danger ? 'error' : undefined} {busy} onclick={() => !busy && onConfirm()}>
      {#if danger}<Glyph name="danger" />{/if}<Show content={confirmLabel} />
    </Button>
  {/snippet}
  {#if children}<div data-part="text" id={uid}>{@render children()}</div>{/if}
</Dialog>
