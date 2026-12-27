import type { Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { createAttachmentKey } from 'svelte/attachments';
import type { HTMLAttributes } from 'svelte/elements';
import { createFloatControl } from '@tiles-kit/binding';
import type { FloatApi as Api } from '@tiles-kit/binding';
import type { Tone } from '@tiles-kit/components';
import { createTurn, follow } from '../binding/control.svelte.js';

export interface FloatApi extends Omit<Api, 'isOpen'> {
  isOpen(): boolean;
}

export interface FloatTrigger {
  popovertarget: string;
  [key: symbol]: Attachment<Element>;
}

export interface FloatProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'popover'> {
  trigger?: Snippet<[props: FloatTrigger]> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  side?: 'top' | 'bottom' | 'start' | 'end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  tone?: Tone | undefined;
}

export interface Float {
  readonly trigger: FloatTrigger;
  open(from?: Parameters<Api['open']>[0]): void;
  close(): void;
  isOpen(): boolean;
}

export function useFloat<O extends object>(
  create: Parameters<typeof createFloatControl<O>>[0],
  options: O,
  node: () => HTMLElement | undefined,
  read: () => {
    id: string;
    hasTrigger: boolean;
    open: boolean | undefined;
    onOpenChange: (open: boolean) => void;
  },
): Float {
  let button = $state.raw<Element | null>(null);
  let api: Api | null = null;
  const turn = createTurn();
  const key = createAttachmentKey();
  const attach = (el: Element) => {
    button = el;
    return () => {
      if (button === el) button = null;
    };
  };
  const expose = (made: Api) => {
    api = made;
    return () => {
      api = null;
    };
  };
  const control = createFloatControl(create, options, () => ({ ...read(), expose, mutable: true }), turn.next);
  follow(
    () => void [node(), button, turn.now, read()],
    () => control.sync(node(), turn.now),
    control.destroy,
  );
  return {
    get trigger() {
      return { popovertarget: read().id, [key]: attach };
    },
    open: (from) => api?.open(from),
    close: () => api?.close(),
    isOpen: () => api?.isOpen ?? false,
  };
}
