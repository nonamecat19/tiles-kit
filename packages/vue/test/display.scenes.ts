import { defineComponent, h, ref } from 'vue';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  Dot,
  Empty,
  Header,
  Kbd,
  Loading,
  Notice,
  Skeleton,
  Spinner,
  Stat,
} from '../src/index';
import { give, log } from './page';

const plus = () => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, [h('path', { d: 'M12 5v14M5 12h14' })]);
const Link = defineComponent({
  props: { href: { type: String, required: true } },
  setup:
    (props, { slots }) =>
    () =>
      h('a', { 'data-router': '', href: props.href }, slots['default']?.()),
});
const GOOD =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

export const DisplayScene = defineComponent(() => {
  const pressed = ref(false);
  const picked = ref(false);
  const skills = ref(['React', 'Vue']);
  const kind = ref<'warning' | 'error'>('error');
  const badge = ref<{ $el: HTMLElement } | null>(null);
  const card = ref<{ $el: HTMLElement } | null>(null);
  give({
    refs: () => [badge.value?.$el.dataset['tk'], card.value?.$el.localName],
    setKind: (next: 'warning' | 'error') => void (kind.value = next),
  });
  return () =>
    h('main', { style: { display: 'grid', gap: '12px' } }, [
      h(
        Header,
        { level: 1, title: 'Jobs', note: 'Two new today', id: 'page' },
        { actions: () => h(Button, null, () => 'Refresh') },
      ),
      h(Header, { title: 'Saved', id: 'section' }),
      h('p', [
        h(Badge, { ref: badge, id: 'active', kind: 'done', look: 'soft', class: 'mine' }, () => 'Active'),
        h(Badge, { id: 'count' }, () => '3'),
        h(Dot, { label: 'Healthy', kind: 'done' }),
        h(Kbd, null, () => 'K'),
      ]),
      h('p', [
        h(Chip, { pressed: pressed.value, onClick: () => (pressed.value = !pressed.value) }, () => 'Remote'),
        h(Chip, { pressed: false, disabled: true, onClick: () => log('disabled') }, () => 'Office'),
        skills.value.map((skill) =>
          h(
            Chip,
            {
              key: skill,
              removeLabel: `Remove ${skill}`,
              onRemove: () => void (skills.value = skills.value.filter((one) => one !== skill)),
            },
            () => skill,
          ),
        ),
        h(
          Chip,
          { id: 'still' },
          { icon: () => h(Avatar, { name: 'Ann Lee', 'aria-hidden': true }), default: () => 'Ann' },
        ),
      ]),
      h('p', [
        h(Avatar, { name: 'Ann Mary Lee', id: 'ann' }),
        h(Avatar, { name: 'Єва', id: 'eva', tone: 'b', scale: 'l' }),
        h(Avatar, { name: 'Broken', src: 'data:image/png;base64,AAAA', id: 'broken' }),
        h(Avatar, { name: 'Good', src: GOOD, id: 'good' }),
        h(Avatar, { square: true, id: 'icon' }, { icon: plus }),
      ]),
      h(
        Card,
        { title: 'Kitchen', note: 'Four tiles', footer: 'Today', level: 4, id: 'plain' },
        { actions: () => h(Button, { icon: true, 'aria-label': 'Add' }), default: () => 'Text' },
      ),
      h(Card, { id: 'bare' }, { actions: () => h(Button, null, () => 'Only an action') }),
      h(
        Card,
        {
          ref: card,
          title: 'Pick me',
          note: 'Note',
          pressed: picked.value,
          onClick: () => void (picked.value = !picked.value),
        },
        () => 'Body',
      ),
      h(Card, { as: Link, href: '#job', title: 'Job', current: true }, () => 'Text'),
      h(Divider, { id: 'line' }),
      h(Divider, { label: 'or', id: 'or' }),
      h(Stat, { caption: 'Applied', value: '128', delta: '12%', trend: 'down', id: 'stat' }, { icon: plus }),
      h(Stat, { caption: 'Seen', value: '4', delta: 'same', id: 'same' }),
      h(Spinner, { label: 'Searching' }),
      h(Spinner, { label: 'Hidden words', hideLabel: true }),
      h(Loading, { label: 'Loading jobs' }),
      h(Loading, { label: 'Loading people' }, () => h(Skeleton, { shape: 'circle', scale: 's' })),
      h(
        Notice,
        { kind: kind.value, title: 'Could not load', id: 'notice' },
        {
          actions: () => h(Button, { look: 'line', scale: 's', onClick: () => log('retry') }, () => 'Retry'),
          default: () => 'Check the network',
        },
      ),
      h(Notice, { kind: 'done', word: 'Готово', id: 'done' }, () => 'Saved'),
      h(
        Empty,
        { title: 'No jobs yet', level: 3, id: 'empty' },
        { icon: plus, actions: () => h(Button, null, () => 'Search'), default: () => 'Try fewer filters' },
      ),
    ]);
});
