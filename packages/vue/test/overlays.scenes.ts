import { defineComponent, h, ref } from 'vue';
import {
  Button,
  Confirm,
  Dialog,
  Disclosure,
  Menu,
  MenuCheck,
  MenuGroup,
  MenuItem,
  MenuRadio,
  Popover,
  Tooltip,
} from '../src/index';
import type { MenuApi, PopoverApi } from '../src/index';
import { give, log, useScene } from './page';

const icon = () => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });

export const Overlays = defineComponent(() => {
  const state = useScene({ round: 0, refuse: false, busy: false, extra: false });
  const grid = ref(false);
  const order = ref('name');
  const filter = ref(false);
  const asking = ref(false);
  const sheet = ref(false);
  const more = ref(false);
  const menu = ref<MenuApi | null>(null);
  const popover = ref<PopoverApi | null>(null);
  give({ menu, popover, showFilter: (open: boolean) => void (filter.value = open) });

  return () => {
    const { round, refuse, busy, extra } = state.value;
    return [
      h(
        Menu,
        { ref: menu, class: 'mine', 'onUpdate:open': (open: boolean) => log(`menu ${open}`) },
        {
          trigger: () => h(Button, { key: round }, () => 'More'),
          default: () => [
            h(MenuItem, { onClick: () => (asking.value = true), danger: true }, { icon, default: () => 'Delete' }),
            h(MenuItem, { disabled: true, onClick: () => log('disabled'), note: 'Not now' }, () => 'Copy'),
            h(MenuItem, { as: 'a', href: '#help', end: 'F1' }, () => 'Help'),
            extra ? h(MenuItem, null, () => 'Extra') : null,
            h('hr'),
            h(
              MenuCheck,
              {
                checked: grid.value,
                'onUpdate:checked': (next: boolean) => {
                  log(`grid ${next}`);
                  if (!refuse) grid.value = next;
                },
              },
              () => 'Grid',
            ),
            h(MenuGroup, { label: 'Order' }, () =>
              ['name', 'date'].map((one) =>
                h(
                  MenuRadio,
                  { key: one, checked: order.value === one, onClick: () => (order.value = one) },
                  () => `By ${one}`,
                ),
              ),
            ),
          ],
        },
      ),
      h(Tooltip, { text: 'Settings', label: true }, () => h(Button, { icon: true, popovertarget: 'settings' }, icon)),
      h(Menu, { id: 'settings' }, () => h(MenuItem, null, () => 'Size')),
      h(
        Popover,
        {
          title: 'Filters',
          open: filter.value,
          ref: popover,
          'onUpdate:open': (open: boolean) => {
            log(`filter ${open}`);
            if (!refuse) filter.value = open;
          },
        },
        {
          trigger: () => h(Button, null, () => 'Filter'),
          default: () => h('button', { type: 'button', onClick: () => (filter.value = false) }, 'Done'),
        },
      ),
      h(Button, { onClick: () => (sheet.value = true) }, () => 'Sheet'),
      h(
        Dialog,
        { open: sheet.value, onClose: () => (sheet.value = false), title: 'Room', side: 'end', closeLabel: 'Close' },
        () => 'text',
      ),
      h(
        Confirm,
        {
          open: asking.value,
          title: 'Delete the wall?',
          confirmLabel: 'Delete now',
          danger: true,
          busy,
          onConfirm: () => {
            log('confirm');
            asking.value = false;
          },
          onCancel: () => {
            log('cancel');
            asking.value = false;
          },
        },
        () => 'It cannot be undone.',
      ),
      h(
        Disclosure,
        { title: 'First', note: '1', defaultOpen: true, 'onUpdate:open': (open: boolean) => log(`first ${open}`) },
        () => 'first text',
      ),
      h(
        Disclosure,
        {
          title: 'Second',
          open: more.value,
          'onUpdate:open': (open: boolean) => {
            log(`second ${open}`);
            if (!refuse) more.value = open;
          },
        },
        () => 'second text',
      ),
    ];
  };
});
