<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { NotificationKind, Tone } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface NoticeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    kind?: NotificationKind | undefined;
    word?: string | undefined;
    title?: Content | null | undefined;
    actions?: Content | null | undefined;
    tone?: Tone | undefined;
  }
</script>

<script lang="ts">
  import { KIND_WORDS } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';

  let { kind = 'info', word, title, actions, tone, children, ...rest }: NoticeProps = $props();
</script>

{#snippet said()}<span data-part="word">{`${word ?? KIND_WORDS[kind]}: `}</span>{/snippet}

<div
  {...merge({ role: kind === 'error' ? 'alert' : 'status' }, rest, {
    'data-tk': 'notice',
    'data-kind': kind,
    'data-tone': tone,
  })}
>
  <span data-part="mark" aria-hidden="true"></span>
  <div data-part="content">
    {#if title != null}<p data-part="title">{@render said()}<Show content={title} /></p>{/if}
    {#if children}<div data-part="text">
        {#if title == null}{@render said()}{/if}{@render children()}
      </div>{/if}
    {#if actions != null}<div data-part="actions"><Show content={actions} /></div>{/if}
  </div>
</div>
