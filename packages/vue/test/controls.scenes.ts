import { defineComponent, h } from 'vue';
import { masonry } from '@tiles-kit/themes';
import { Choices, Field, FileInput, Radio, Range, Rating, Search, Stepper, Tags, Theme } from '../src/index';
import { log, useScene } from './page';

const START = {
  guests: 2 as number | null,
  pay: [20, 80] as [number, number],
  skills: ['React', 'Salt, sea'] as string[],
  query: 'tiles',
  stars: 0,
  error: null as string | null,
  refuse: false,
  name: 'skills',
};

export const Controls = defineComponent(() => {
  const state = useScene(START);
  const change =
    <K extends keyof typeof START>(key: K) =>
    (value: (typeof START)[K]) => {
      log(`${key} ${JSON.stringify(value)}`);
      if (!state.value.refuse) state.value = { ...state.value, [key]: value };
    };
  return () => {
    const { guests, pay, skills, query, stars, error, name } = state.value;
    return h(Theme, { theme: masonry, mode: 'light' }, () =>
      h('form', { id: 'form' }, [
        h(Field, { label: 'Guests', hint: 'Up to 9', error }, () =>
          h(Stepper, { min: 0, max: 9, modelValue: guests, 'onUpdate:modelValue': change('guests') }),
        ),
        h(Field, { label: 'Pay', hint: 'Per month', error }, () =>
          h(Range, {
            gap: 10,
            step: 5,
            modelValue: pay,
            'onUpdate:modelValue': change('pay'),
            format: (value: number) => `${value} k`,
            name: 'pay',
          }),
        ),
        h(Field, { label: 'Skills', hint: 'Press Enter', error }, () =>
          h(Tags, { name, modelValue: skills, 'onUpdate:modelValue': change('skills') }),
        ),
        h(Field, { label: 'Rooms', hint: 'Any order' }, () =>
          h(Tags, {
            name: 'rooms',
            defaultValue: ['Hall'],
            'onUpdate:modelValue': (rooms: string[]) => log(`rooms ${rooms.join()}`),
          }),
        ),
        h(Field, { label: 'Find', hint: 'By name', error }, () =>
          h(Search, { modelValue: query, 'onUpdate:modelValue': change('query') }),
        ),
        h(Field, { label: 'Taste', hint: 'One to five', error }, () =>
          h(Rating, { empty: 'No rating', modelValue: stars, 'onUpdate:modelValue': change('stars') }),
        ),
        h(Field, { label: 'Photos', hint: 'JPEG', error }, () =>
          h(FileInput, { look: 'drop', multiple: true, name: 'photos' }),
        ),
        h(Rating, { readOnly: true, modelValue: 3.5, words: (value: number) => `Rated ${value}` }),
        h(Choices, { legend: 'View', look: 'segments', hideLegend: true, scale: 's' }, () => [
          h(Radio, { name: 'view', value: 'day', defaultChecked: true }, () => 'Day'),
          h(Radio, { name: 'view', value: 'week' }, () => 'Week'),
        ]),
      ]),
    );
  };
});
