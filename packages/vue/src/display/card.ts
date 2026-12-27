import { defineComponent, h, mergeProps } from 'vue';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes } from 'vue';
import type { Scale, Tone } from '@tiles-kit/components';
import { box, content, element, list } from '../binding/nodes';
import type { As, Part, Slot } from '../binding/part';
import { call, flag, given, tell, text, words } from '../binding/props';
import { Header } from './header';
import type { HeadingLevel } from './header';

const card = {
  as: given<As>([String, Object, Function]),
  href: text<string>(),
  onClick: call<[event: MouseEvent]>(),
  title: words,
  note: words,
  footer: words,
  look: text<'line'>(),
  tone: text<Tone>(),
  scale: text<Scale>(),
  current: flag,
  pressed: flag,
  level: given<HeadingLevel>(Number),
};

export interface CardParts {
  title?: string | number | undefined;
  note?: string | number | undefined;
  footer?: string | number | undefined;
  look?: 'line' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

export interface CardLinkProps extends CardParts, Omit<AnchorHTMLAttributes, keyof CardParts | 'href'> {
  as?: As | undefined;
  href: string;
  current?: boolean | undefined;
  pressed?: undefined;
  level?: undefined;
}
export interface CardButtonProps extends CardParts, Omit<ButtonHTMLAttributes, keyof CardParts | 'onClick'> {
  as?: undefined;
  href?: undefined;
  current?: undefined;
  level?: undefined;
  onClick: (event: MouseEvent) => void;
  pressed?: boolean | undefined;
}
export interface CardPlainProps extends CardParts, Omit<HTMLAttributes, keyof CardParts | 'onClick'> {
  as?: As | undefined;
  href?: undefined;
  onClick?: undefined;
  current?: undefined;
  pressed?: undefined;
  level?: HeadingLevel | undefined;
}
export type CardProps = CardLinkProps | CardButtonProps | CardPlainProps;
export interface CardSlots {
  default?: Slot;
  title?: Slot;
  note?: Slot;
  footer?: Slot;
  actions?: Slot;
}

export const Card = defineComponent({
  name: 'TkCard',
  inheritAttrs: false,
  props: card,
  setup(props, { attrs, slots }) {
    const click = (event: MouseEvent) => tell(props.onClick, event);
    return () => {
      const { href, as, scale } = props;
      const isLink = href !== undefined || attrs['to'] !== undefined;
      const isButton = !isLink && props.onClick !== undefined;
      const part = isLink || isButton ? 'span' : 'div';
      const title = content(slots, 'title', props.title);
      const note = content(slots, 'note', props.note);
      const actions = part === 'div' ? content(slots, 'actions') : undefined;
      const hasTitle = title !== undefined || note !== undefined;
      const still = () =>
        h('span', { 'data-tk': 'header', 'data-scale': 's' }, [
          h('span', { 'data-part': 'text' }, [
            box('span', { 'data-part': 'title' }, title),
            box('span', { 'data-part': 'note' }, note),
          ]),
        ]);
      const given = (inside: typeof title) => (inside === undefined ? undefined : () => [...list(inside)]);
      const full = () =>
        h(
          Header,
          { level: props.level ?? 3, scale: 's' },
          { title: given(title), note: given(note), actions: given(actions) },
        );
      const head = part === 'span' ? hasTitle && still() : (hasTitle || actions !== undefined) && full();
      return element(
        isButton ? 'button' : (as ?? (isLink ? 'a' : 'div')),
        mergeProps(
          {
            type: isButton ? 'button' : undefined,
            'aria-pressed': isButton ? props.pressed : undefined,
            'aria-current': isLink && props.current ? 'page' : undefined,
          },
          attrs,
          {
            ...(href === undefined ? {} : { href }),
            ...(props.onClick ? { onClick: click } : {}),
            'data-tk': 'card',
            'data-look': props.look,
            'data-tone': props.tone,
            'data-scale': scale,
          },
        ),
        [
          head || null,
          box(part, { 'data-part': 'body' }, content(slots, 'default')),
          box(part, { 'data-part': 'footer' }, content(slots, 'footer', props.footer)),
        ],
      );
    };
  },
}) as unknown as Part<CardProps, CardSlots>;
