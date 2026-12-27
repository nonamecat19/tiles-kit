import { StrictMode, useLayoutEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { masonry } from '@tiles-kit/themes';
import { Choices, Field, FileInput, Radio, Range, Rating, Search, Stepper, Tags, Theme } from '../src/index';
import { log } from './scenes';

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

export function Controls(): ReactElement {
  const [state, setState] = useState(START);
  const patch = (next: Partial<typeof START>) => setState((old) => ({ ...old, ...next }));
  useLayoutEffect(() => {
    Object.assign(window, { set: (next: Partial<typeof START>) => flushSync(() => patch(next)) });
  }, []);
  const change = <K extends keyof typeof START>(key: K, value: (typeof START)[K]) => {
    log(`${key} ${JSON.stringify(value)}`);
    if (!state.refuse) patch({ [key]: value });
  };
  const { error } = state;

  return (
    <StrictMode>
      <Theme theme={masonry} mode="light">
        <form id="form">
          <Field label="Guests" hint="Up to 9" error={error}>
            <Stepper min={0} max={9} value={state.guests} onValueChange={(guests) => change('guests', guests)} />
          </Field>
          <Field label="Pay" hint="Per month" error={error}>
            <Range
              gap={10}
              step={5}
              value={state.pay}
              onValueChange={(pay) => change('pay', pay)}
              format={(value) => `${value} k`}
              name="pay"
            />
          </Field>
          <Field label="Skills" hint="Press Enter" error={error}>
            <Tags name={state.name} value={state.skills} onValueChange={(skills) => change('skills', skills)} />
          </Field>
          <Field label="Rooms" hint="Any order">
            <Tags name="rooms" defaultValue={['Hall']} onValueChange={(rooms) => log(`rooms ${rooms.join()}`)} />
          </Field>
          <Field label="Find" hint="By name" error={error}>
            <Search value={state.query} onChange={(event) => change('query', event.currentTarget.value)} />
          </Field>
          <Field label="Taste" hint="One to five" error={error}>
            <Rating empty="No rating" value={state.stars} onValueChange={(stars) => change('stars', stars)} />
          </Field>
          <Field label="Photos" hint="JPEG" error={error}>
            <FileInput look="drop" multiple name="photos" />
          </Field>
          <Rating readOnly value={3.5} words={(value) => `Rated ${value}`} />
          <Choices legend="View" look="segments" hideLegend scale="s">
            <Radio name="view" value="day" defaultChecked>
              Day
            </Radio>
            <Radio name="view" value="week">
              Week
            </Radio>
          </Choices>
        </form>
      </Theme>
    </StrictMode>
  );
}
