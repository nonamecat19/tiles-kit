<script lang="ts" module>
  import type { HTMLDetailsAttributes } from 'svelte/elements';
  import type { Scale, Tone } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface DisclosureProps extends Omit<HTMLDetailsAttributes, 'title' | 'open' | 'bind:open'> {
    title: Content;
    icon?: Content | null | undefined;
    note?: Content | null | undefined;
    open?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    look?: 'cards' | undefined;
    tone?: Tone | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { createDisclosureControl } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import { createTurn, follow } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';

  let {
    title,
    icon,
    note,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    ontoggle,
    look,
    tone,
    scale,
    children,
    ...rest
  }: DisclosureProps = $props();

  let node = $state.raw<HTMLDetailsElement>();
  const turn = createTurn();
  const control = createDisclosureControl(
    () => ({
      open,
      defaultOpen,
      onOpenChange(next) {
        open = next;
        onOpenChange?.(next);
      },
    }),
    turn.next,
  );
  const first = untrack(() => control.isOpen);
  follow(
    () => void [node, open, turn.now],
    () => control.sync(node, turn.now),
  );

  const toggle = (event: ToggleEvent & { currentTarget: EventTarget & HTMLDetailsElement }) => {
    ontoggle?.(event);
    control.toggled(event.currentTarget);
  };
</script>

<details
  bind:this={node}
  {...merge(rest, { 'data-tk': 'disclosure', 'data-look': look, 'data-tone': tone, 'data-scale': scale })}
  open={first}
  ontoggle={toggle}
>
  <summary>
    <Show content={icon} /><span data-part="title"><Show content={title} /></span>{#if note != null}<span
        data-part="note"
      >
        <Show content={note} />
      </span>{/if}
  </summary>
  <div data-part="body">{@render children?.()}</div>
</details>
