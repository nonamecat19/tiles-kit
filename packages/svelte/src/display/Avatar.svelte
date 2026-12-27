<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Scale, Tone } from '@tiles-kit/components';
  import type { Content } from '../binding/content.js';

  export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    name?: string | undefined;
    src?: string | undefined;
    initials?: string | undefined;
    icon?: Content | null | undefined;
    square?: boolean | undefined;
    tone?: Tone | undefined;
    scale?: Scale | undefined;
  }
</script>

<script lang="ts">
  import { initialsOf } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import Show from '../binding/Show.svelte';
  import Photo from './Photo.svelte';

  let { name, src, initials, icon, square, tone, scale, ...rest }: AvatarProps = $props();
</script>

<span
  {...merge(name ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true }, rest, {
    'data-tk': 'avatar',
    'data-square': square ? '' : undefined,
    'data-tone': tone,
    'data-scale': scale,
  })}
>
  {#if icon != null}<Show content={icon} />{:else}<span aria-hidden="true">
      {initials ?? initialsOf(name ?? '')}
    </span>{/if}{#if src}{#key src}<Photo {src} />{/key}{/if}
</span>
