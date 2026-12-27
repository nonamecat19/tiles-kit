import { defineComponent, h, mergeProps, withMemo } from 'vue';
import type { HTMLAttributes, PublicProps, VNode } from 'vue';
import { barShares } from '@tiles-kit/binding';
import { bars } from '@tiles-kit/components';
import type { Bars as BarsWidget, BarsItem, BarsOptions, Scale } from '@tiles-kit/components';
import { follow, useWidget } from '../binding/control';
import { content, list } from '../binding/nodes';
import type { PartInstance, Slot } from '../binding/part';
import { call, count, flag, given, needed, tell, text, words } from '../binding/props';

export interface BarsProps<T extends BarsItem = BarsItem>
  extends Omit<HTMLAttributes, 'onSelect'>, Omit<BarsOptions<T>, 'data' | 'label'> {
  data: readonly T[];
  label?: string | number | undefined;
  scale?: Scale | undefined;
}
export interface BarsSlots {
  label?: Slot;
}

export const Bars = defineComponent({
  name: 'TkBars',
  inheritAttrs: false,
  props: {
    data: needed<readonly BarsItem[]>(Array),
    label: words,
    look: text<NonNullable<BarsOptions['look']>>(),
    format: given<NonNullable<BarsOptions['format']>>(),
    short: given<NonNullable<BarsOptions['short']>>(),
    labels: given<NonNullable<BarsOptions['labels']>>(),
    min: count,
    max: count,
    highlight: given<NonNullable<BarsOptions['highlight']>>(),
    grid: flag,
    mark: given<NonNullable<BarsOptions['mark']>>(),
    empty: text<string>(),
    locale: text<string>(),
    onSelect: call<[item: BarsItem, index: number]>(),
    scale: text<Scale>(),
  },
  setup(props, { attrs, slots }) {
    const select = (item: BarsItem, index: number) => tell(props.onSelect, item, index);
    const options = (): BarsOptions => {
      const { data, look = 'columns', format, short, labels, min, max, highlight, grid, mark, empty, locale } = props;
      const onSelect = props.onSelect && select;
      return { data, look, format, short, labels, min, max, highlight, grid, mark, empty, locale, onSelect };
    };
    const [node] = useWidget<HTMLElement, BarsOptions, BarsWidget>((el, given) => bars(el, given), options);
    const plot = () => {
      const { data, max } = props;
      const shares = barShares(data, max);
      return h(
        'ul',
        { role: 'list', 'data-part': 'plot', style: { '--tk-n': data.length } },
        data.map((item, i) =>
          h('li', { key: i, 'data-part': 'bar', style: { '--tk-to': shares[i] } }, [
            h('span', { 'data-part': 'label' }, item.label),
            ' ',
            h('span', { 'data-part': 'value' }, item.value === null ? undefined : String(item.value)),
          ]),
        ),
      );
    };
    const kept: VNode[] = [];

    return () => {
      follow(options());
      return h(
        'figure',
        mergeProps(attrs, {
          'data-tk': 'bars',
          'data-look': props.look === 'rows' ? 'rows' : undefined,
          'data-scale': props.scale,
          ref: node,
        }),
        [h('figcaption', [...list(content(slots, 'label', props.label))]), withMemo([], plot, kept, 0)],
      );
    };
  },
}) as unknown as new <T extends BarsItem = BarsItem>(
  props: BarsProps<T> & PublicProps,
) => PartInstance<BarsProps<T>, BarsSlots, {}>;
