import '@tiles-kit/vue/css';
import { h, ref } from 'vue';
import { Button, Dialog, Field, Input, Theme, Tile, Wall } from '@tiles-kit/vue';
import type { ButtonProps, DialogProps, WallApi } from '@tiles-kit/vue';
import { masonry } from '@tiles-kit/themes';

const order = ref<string[]>(['a']);
const name = ref('');

export const save = (stage: WallApi<'a'>): 'a'[] => stage.save().order;
export const wall = new Wall<'a'>({ gap: 1, order: ['a'], 'onUpdate:order': (next: 'a'[]) => next });
export const page = () =>
  h(Theme, { theme: masonry, page: true }, () => [
    h(
      Wall,
      { gap: 1, order: order.value, 'onUpdate:order': (next: string[]) => (order.value = next) },
      { tile: ({ id }: { id: string }) => h(Tile, { id, size: { w: 2, h: 1 } }) },
    ),
    h(Field, { label: 'Name' }, () =>
      h(Input, { modelValue: name.value, 'onUpdate:modelValue': (next: unknown) => (name.value = String(next)) }),
    ),
    h(Dialog, { open: false, title: 'Box', 'onUpdate:open': (next: boolean) => next }, () => 'text'),
    h(Button, { look: 'hot', onClick: () => {} }, () => 'Save'),
  ]);

export const good: ButtonProps = { look: 'hot', busy: true };
// @ts-expect-error
export const gap = new Wall({ gpa: 1 });
// @ts-expect-error
export const id = h(Tile, { id: 5 });
// @ts-expect-error
export const look: ButtonProps = { look: 'cold' };
// @ts-expect-error
export const open: DialogProps = { open: 'yes' };
// @ts-expect-error
export const theme = h(Theme, { theme: 'masonry' });
