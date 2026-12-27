import { defineComponent, h, mergeProps, withMemo } from 'vue';
import type { HTMLAttributes, PublicProps, VNode, VNodeChild } from 'vue';
import { donut, donutView } from '@tiles-kit/components';
import type { Donut as DonutWidget, DonutItem, DonutOptions, Scale } from '@tiles-kit/components';
import { follow, useWidget } from '../binding/control';
import { content, list } from '../binding/nodes';
import type { PartInstance, Slot } from '../binding/part';
import { call, flag, given, needed, tell, text, words } from '../binding/props';

export interface DonutProps<T extends DonutItem = DonutItem>
  extends Omit<HTMLAttributes, 'onSelect'>, Omit<DonutOptions<T>, 'data' | 'label'> {
  data: readonly T[];
  label?: string | number | undefined;
  'onUpdate:selected'?: ((index: number) => void) | undefined;
  scale?: Scale | undefined;
}
export interface DonutSlots {
  label?: Slot;
}

type View = ReturnType<typeof donutView>;

const paper = ({ slot, tone }: View['rows'][number]) => ({ 'data-slot': slot, 'data-tone': tone });
const spaced = (parts: readonly VNode[]): VNodeChild[] => parts.flatMap((part, i) => (i ? [' ', part] : [part]));

function middle({ total }: View, { look, center, empty }: DonutOptions): VNode[] {
  if (total <= 0) return [h('div', { 'data-part': 'none' }, empty ?? 'No data')];
  if (look !== 'ring' || !center) return [];
  const { value, label } = center;
  const n = { '--tk-n': [...(value ?? '')].length };
  return [
    h('div', { 'data-part': 'center' }, [
      value ? h('span', { 'data-part': 'value', style: n }, value) : '',
      ' ',
      label ? h('span', { 'data-part': 'label' }, label) : '',
    ]),
  ];
}

function plotOf(options: DonutOptions): VNode {
  const { data, look, format, locale, empty, selected } = options;
  const view = donutView({ data, look, format, locale: locale ?? 'en', empty, selected });
  return h('div', { 'data-part': 'plot' }, [
    h('div', { 'data-part': 'disc', 'data-empty': view.total > 0 ? undefined : '' }, [
      ...view.rows.flatMap((row, i) =>
        row.fill || row.edge
          ? [
              h('span', {
                key: i,
                'data-part': 'arc',
                ...paper(row),
                style: { '--tk-fill': row.fill || undefined, '--tk-edge': row.edge },
              }),
            ]
          : [],
      ),
      ...middle(view, options),
    ]),
    h(
      'ul',
      { role: 'list', 'data-part': 'legend' },
      view.rows.map((row, i) =>
        h(
          'li',
          {
            key: i,
            'data-part': 'item',
            'data-selected': i === selected ? '' : undefined,
            'data-empty': row.to > row.from ? undefined : '',
          },
          [
            h('span', { 'data-part': 'swatch', ...paper(row) }),
            ...spaced([
              h('span', { 'data-part': 'label' }, row.label),
              h('span', { 'data-part': 'value' }, row.text),
              h('span', { 'data-part': 'share' }, row.percent),
            ]),
          ],
        ),
      ),
    ),
  ]);
}

export const Donut = defineComponent({
  name: 'TkDonut',
  inheritAttrs: false,
  props: {
    data: needed<readonly DonutItem[]>(Array),
    label: words,
    look: text<NonNullable<DonutOptions['look']>>(),
    format: given<NonNullable<DonutOptions['format']>>(),
    locale: text<string>(),
    empty: text<string>(),
    center: given<NonNullable<DonutOptions['center']>>(Object),
    legend: flag,
    selected: given<number | null>(Number),
    onSelect: call<[item: DonutItem, index: number]>(),
    'onUpdate:selected': call<[index: number]>(),
    scale: text<Scale>(),
  },
  setup(props, { attrs, slots }) {
    const select = (item: DonutItem, index: number) => {
      tell(props.onSelect, item, index);
      tell(props['onUpdate:selected'], index);
    };
    const options = (): DonutOptions => {
      const { data, look = 'ring', format, locale, empty, center = null, legend = true, selected } = props;
      const onSelect = props.onSelect || props['onUpdate:selected'] ? select : undefined;
      return { data, look, format, locale, empty, center, legend, selected, onSelect };
    };
    const [node] = useWidget<HTMLElement, DonutOptions, DonutWidget>((el, given) => donut(el, given), options);
    const kept: VNode[] = [];

    return () => {
      follow(options());
      return h(
        'figure',
        mergeProps(attrs, {
          'data-tk': 'donut',
          'data-look': props.look === 'pie' ? 'pie' : undefined,
          'data-legend': props.legend === false ? 'off' : undefined,
          'data-scale': props.scale,
          ref: node,
        }),
        [
          h('figcaption', [...list(content(slots, 'label', props.label))]),
          withMemo([], () => plotOf(options()), kept, 0),
        ],
      );
    };
  },
}) as unknown as new <T extends DonutItem = DonutItem>(
  props: DonutProps<T> & PublicProps,
) => PartInstance<DonutProps<T>, DonutSlots, {}>;
