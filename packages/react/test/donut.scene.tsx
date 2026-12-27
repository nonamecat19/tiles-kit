import { StrictMode, useState } from 'react';
import { masonry } from '@tiles-kit/themes';
import { Donut, Theme } from '../src/index';

const log = (text: string) => ((globalThis as { log?: string[] }).log ??= []).push(text);
const DATA = [
  { label: 'Rent', value: 600, id: 'r' },
  { label: 'Food', value: 300, id: 'f', tone: 'b' as const },
  { label: 'Lost', value: null, id: 'l' },
  { label: 'Fun', value: 100, id: 'u' },
];

export function DonutScene() {
  const [selected, setSelected] = useState<number | null>(null);
  const [state, setState] = useState({ short: false, pie: false, legend: true, pick: true, shown: true, round: 0 });
  Object.assign(globalThis, { set: (next: Partial<typeof state>) => setState((old) => ({ ...old, ...next })) });
  return (
    <StrictMode>
      <Theme theme={masonry} style={{ padding: 20 }}>
        {state.shown && (
          <Donut
            id="spending"
            className="mine"
            label="Spending"
            data={state.short ? DATA.slice(0, 2) : DATA}
            look={state.pie ? 'pie' : undefined}
            legend={state.legend}
            center={{ value: '1,000', label: 'in May' }}
            format={(value) => `${value} USD`}
            selected={selected}
            onSelect={
              state.pick
                ? ({ id }, index) => {
                    log(`${id}${index} round ${state.round}`);
                    setSelected(index);
                  }
                : undefined
            }
            scale="s"
            ref={(node) => {
              log(node ? 'ref' : 'no ref');
            }}
          />
        )}
        <Donut label="Nothing" data={[]} empty="No spending" locale="en" />
      </Theme>
    </StrictMode>
  );
}
