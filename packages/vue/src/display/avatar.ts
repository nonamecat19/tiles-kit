import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import type { HTMLAttributes } from 'vue';
import { initialsOf } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import type { Part, Props, Slot } from '../binding/part';
import { flag, needed, text } from '../binding/props';

const avatar = {
  name: text<string>(),
  src: text<string>(),
  initials: text<string>(),
  square: flag,
  tone: text<Tone>(),
  scale: text<Scale>(),
};

export type AvatarProps = Props<typeof avatar, HTMLAttributes>;
export interface AvatarSlots {
  icon?: Slot;
}

const Photo = defineComponent({
  name: 'TkPhoto',
  props: { src: needed<string>(String) },
  setup(props) {
    const photo = shallowRef<HTMLImageElement | null>(null);
    const isBroken = ref(false);
    let isLive = true;
    onMounted(() => {
      photo.value?.decode().catch(() => {
        if (isLive) isBroken.value = true;
      });
    });
    onBeforeUnmount(() => {
      isLive = false;
    });
    return () => (isBroken.value ? null : h('img', { ref: photo, src: props.src, alt: '' }));
  },
});

export const Avatar = defineComponent({
  name: 'TkAvatar',
  inheritAttrs: false,
  props: avatar,
  setup(props, { attrs, slots }) {
    return () => {
      const { name, src, initials = initialsOf(name ?? '') } = props;
      const naming = name ? { role: 'img', 'aria-label': name } : { 'aria-hidden': 'true' };
      return h(
        'span',
        mergeProps(naming, attrs, {
          'data-tk': 'avatar',
          'data-square': props.square ? '' : undefined,
          'data-tone': props.tone,
          'data-scale': props.scale,
        }),
        [
          slots['icon'] ? slots['icon']({}) : h('span', { 'aria-hidden': 'true' }, initials),
          src ? h(Photo, { key: src, src }) : null,
        ],
      );
    };
  },
}) as unknown as Part<AvatarProps, AvatarSlots>;
