import { defineComponent, h, ref } from 'vue';
import { masonry } from '@tiles-kit/themes';
import { Donut, Theme } from '../src/index';
import { log, useScene } from './page';

interface Cost {
  label: string;
  value: number | null;
  id: string;
  tone?: 'b';
}

const DATA: Cost[] = [
  { label: 'Rent', value: 600, id: 'r' },
  { label: 'Food', value: 300, id: 'f', tone: 'b' },
  { label: 'Lost', value: null, id: 'l' },
  { label: 'Fun', value: 100, id: 'u' },
];

export const DonutScene = defineComponent(() => {
  const selected = ref<number | null>(null);
  const state = useScene({ short: false, pie: false, legend: true, pick: true, shown: true, round: 0 });
  return () => {
    const { short, pie, legend, pick, shown, round } = state.value;
    return h(Theme, { theme: masonry, style: { padding: '20px' } }, () => [
      shown
        ? h(Donut<Cost>, {
            id: 'spending',
            class: 'mine',
            label: 'Spending',
            data: short ? DATA.slice(0, 2) : DATA,
            look: pie ? 'pie' : undefined,
            legend,
            center: { value: '1,000', label: 'in May' },
            format: (value: number) => `${value} USD`,
            selected: selected.value,
            onSelect: pick
              ? ({ id }: Cost, index: number) => {
                  log(`${id}${index} round ${round}`);
                  selected.value = index;
                }
              : undefined,
            scale: 's',
          })
        : null,
      h(Donut, { label: 'Nothing', data: [], empty: 'No spending', locale: 'en' }),
    ]);
  };
});
