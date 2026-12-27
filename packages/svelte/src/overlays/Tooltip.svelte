<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Tone } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface TooltipTrigger {
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
    [key: symbol]: Attachment<Element>;
  }

  export interface TooltipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'id'> {
    text: Content;
    children: Snippet<[props: TooltipTrigger]>;
    label?: boolean | undefined;
    side?: 'top' | 'bottom' | 'start' | 'end' | undefined;
    tone?: Tone | undefined;
    delay?: number | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import { tooltip } from '@tiles-kit/components';
  import type { TooltipOptions } from '@tiles-kit/components';
  import { merge } from '../binding/attributes.js';
  import { useWidget } from '../binding/control.svelte.js';
  import Show from '../binding/Show.svelte';
  import { followStyle } from '../binding/style.svelte.js';

  let { text, children, label = false, side, tone, delay, style, ...rest }: TooltipProps = $props();

  const uid = $props.id();
  let node = $state.raw<HTMLSpanElement>();
  let target = $state.raw<Element | null>(null);
  const key = createAttachmentKey();
  const attach = (el: Element) => {
    target = el;
    return () => {
      if (target === el) target = null;
    };
  };
  const trigger = $derived<TooltipTrigger>({
    [label ? 'aria-labelledby' : 'aria-describedby']: uid,
    [key]: attach,
  });
  const first = untrack(() => style);
  followStyle(
    () => node,
    () => style,
  );
  useWidget(
    () => node,
    (el, options: TooltipOptions) => tooltip(el, options),
    () => ({ label, delay }),
    { track: () => void target, stale: (made) => !made.trigger.isConnected },
  );
</script>

{@render children(trigger)}<span
  bind:this={node}
  style={first}
  {...merge(rest, { 'data-tk': 'tooltip', 'data-side': side, 'data-tone': tone })}
  id={uid}
  role="tooltip"
  popover="manual"
>
  <Show content={text} />
</span>
