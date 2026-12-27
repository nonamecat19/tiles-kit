<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { WallApi as Api, WallSettings, WallState } from '@tiles-kit/binding';
  import type { WallOptions } from '@tiles-kit/core';

  export interface WallApi<Id extends string = string> extends Omit<Api<Id>, 'opened'> {
    opened(): Id | null;
  }

  export interface WallBaseProps<Id extends string>
    extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof WallOptions>, WallSettings, WallState<Id> {}

  export type WallProps<Id extends string = string> = WallBaseProps<Id> &
    ({ order: readonly Id[]; children: Snippet<[Id]> } | { order?: undefined; children?: Snippet });
</script>

<script lang="ts" generics="Id extends string = string">
  import { untrack } from 'svelte';
  import type { Sizes } from '@tiles-kit/core';
  import { createWallControl, splitWall } from '@tiles-kit/binding';
  import { merge } from '../binding/attributes.js';
  import { createTurn, follow, touch } from '../binding/control.svelte.js';
  import { followStyle } from '../binding/style.svelte.js';
  import { createHold, giveWall } from './hold.js';

  let {
    order = $bindable(),
    opened = $bindable(),
    sizes = $bindable(),
    editing,
    onOpenedChange,
    onOrderChange,
    onSizesChange,
    onLayout,
    onRest,
    onError,
    style,
    children,
    ...others
  }: WallProps<Id> = $props();

  let node = $state.raw<HTMLDivElement>();
  let focused: HTMLElement | null = null;
  const parts = $derived(splitWall(others));
  const each = $derived(children as Snippet<[Id]> | undefined);
  const turn = createTurn();
  const hold = createHold();

  const activeNear = (el: HTMLElement | undefined) =>
    (el?.getRootNode() as DocumentOrShadowRoot | undefined)?.activeElement;

  const read = () => ({
    settings: parts[0],
    order,
    opened,
    sizes,
    editing,
    onOpenedChange(id: string | null) {
      opened = id as Id | null;
      onOpenedChange?.(id as Id | null);
    },
    onOrderChange(next: string[]) {
      if (order !== undefined) order = next as Id[];
      onOrderChange?.([...next] as Id[]);
      turn.next();
    },
    onSizesChange(next: Sizes) {
      sizes = next;
      onSizesChange?.(next);
    },
    onLayout: onLayout as WallState['onLayout'],
    onRest,
    onError,
    mutable: true,
  });
  const control = createWallControl(read, turn.next);
  giveWall({ registry: control.registry, hold });

  const first = untrack(() => style);
  followStyle(
    () => node,
    () => style,
  );

  $effect.pre(() => {
    touch(order);
    void turn.now;
    const el = untrack(() => node);
    const active = activeNear(el);
    focused = active && el?.contains(active) ? (active as HTMLElement) : null;
  });

  $effect(() =>
    untrack(() => {
      const el = node!;
      const unwatch = hold.watch(el);
      control.mount(el);
      return () => {
        unwatch();
        control.destroy();
      };
    }),
  );

  follow(
    () => {
      touch(read(), 5);
      void turn.now;
    },
    () => {
      const el = node!;
      hold.mend(el);
      if (focused && el.contains(focused) && activeNear(el) !== focused) focused.focus({ preventScroll: true });
      focused = null;
      control.sync(turn.now);
    },
  );

  const live = () => {
    if (!control.api) throw new Error('tiles-kit: the wall is not on the page');
    return control.api as Api<Id>;
  };
  const readOpened = (): Id | null => live().opened;
  const openTile = (id: Id | null): void => live().open(id);
  export const save: Api<Id>['save'] = () => live().save();
  export const load: Api<Id>['load'] = (saved) => live().load(saved);
  export const info: Api<Id>['info'] = () => live().info();
  export const settled = (): Promise<void> => live().settled();
  export const refresh = (): void => live().refresh();
  const element = $derived(node as HTMLElement);
  export { element, readOpened as opened, openTile as open };
</script>

<div bind:this={node} style={first} {...merge(parts[1])} data-wall="">
  {#if order}{#each order as id (id)}{@render each?.(id)}{/each}{:else}{@render (
      children as Snippet | undefined
    )?.()}{/if}
</div>
