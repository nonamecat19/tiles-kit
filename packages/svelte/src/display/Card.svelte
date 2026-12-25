<script lang="ts">
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import type { CardProps } from './card.js';
  import Header from './Header.svelte';

  let {
    as,
    title,
    note,
    footer,
    look,
    tone,
    scale,
    current,
    pressed,
    actions,
    level = 3,
    children,
    ...rest
  }: CardProps = $props();

  const isLink = $derived(rest.href !== undefined);
  const isButton = $derived(!isLink && rest.onclick != null);
  const isActive = $derived(isLink || isButton);
  const part = $derived(isActive ? 'span' : 'div');
  const tag = $derived(isButton ? 'button' : isLink ? 'a' : (as ?? 'div'));
  const hasTitle = $derived(title != null || note != null);
</script>

<svelte:element
  this={tag}
  {...merge(
    {
      type: isButton ? 'button' : undefined,
      'aria-pressed': isButton ? pressed : undefined,
      'aria-current': isLink && current ? 'page' : undefined,
    },
    rest,
    { 'data-tk': 'card', 'data-look': look, 'data-tone': tone, 'data-scale': scale },
  )}
>
  {#if isActive && hasTitle}<span data-tk="header" data-scale="s">
      <span data-part="text">
        {#if title != null}<span data-part="title"><Show content={title} /></span>{/if}{#if note != null}<span
            data-part="note"
          >
            <Show content={note} />
          </span>{/if}
      </span>
    </span>{:else if !isActive && (hasTitle || actions != null)}<Header
      {title}
      {note}
      {actions}
      {level}
      scale="s"
    />{/if}{#if children}<svelte:element this={part} data-part="body">
      {@render children()}
    </svelte:element>{/if}{#if footer != null}<svelte:element this={part} data-part="footer">
      <Show content={footer} />
    </svelte:element>{/if}
</svelte:element>
