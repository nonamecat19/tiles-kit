<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { FieldControl } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface FieldApi {
    readonly element: HTMLElement;
    readonly control: FieldControl | null;
    check(): boolean;
    setError(message: string | null): void;
  }

  export interface FieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
    label: Content;
    id?: string | undefined;
    hint?: Content | null | undefined;
    error?: string | null | undefined;
    message?: ((control: FieldControl) => string) | undefined;
  }
</script>

<script lang="ts">
  import { createFieldBinding, hintId } from '@tiles-kit/binding';
  import type { FieldApi as Api } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import { createTurn, follow } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';
  import { giveField } from './ids.svelte.js';

  let { label, id, hint, error, message, children, ...rest }: FieldProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLDivElement>();
  let api = $state.raw<Api | null>(null);
  const turn = createTurn();
  const own = $derived(id ?? uid);
  const hinted = $derived(hint == null ? undefined : hintId(own));

  const expose = (made: Api) => {
    api = made;
    return () => {
      api = null;
    };
  };
  const binding = createFieldBinding(() => ({ error, message, expose, mutable: true }));
  giveField({
    get id() {
      return own;
    },
    get label() {
      return typeof label === 'string' ? label : undefined;
    },
    get hint() {
      return hinted;
    },
    refresh: binding.refresh,
    changed: turn.next,
  });

  follow(
    () => void [turn.now, own, hinted, error, message],
    () => binding.sync(node),
    binding.destroy,
  );

  export const check = (): boolean => api?.check() ?? true;
  export const setError = (text: string | null): void => api?.setError(text);
  const element = $derived(node as HTMLElement);
  const control = $derived<FieldControl | null>(api?.control ?? null);
  export { element, control };
</script>

<div bind:this={node} {...merge(rest)} data-tk="field">
  <label for={own}><Show content={label} /></label>{@render children?.()}{#if hint != null}<p
      data-part="hint"
      id={hinted}
    >
      <Show content={hint} />
    </p>{/if}
  <p data-part="error"></p>
</div>
