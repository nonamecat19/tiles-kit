import { useState } from 'react';
import { Field, Slider, Switch, Tile, Wall } from '@tiles-kit/react';
import type { Sizes } from '@tiles-kit/react';

const TILES = {
  clock: { size: { w: 3, h: 2 }, tone: 'a', text: '14:05' },
  mail: { size: { w: 2, h: 1 }, tone: 'b', text: '7 messages' },
  map: { size: { w: 1, h: 1 }, tone: 'c', text: 'Map' },
  tasks: { size: { w: 2, h: 1 }, tone: 'd', text: '4 tasks' },
  notes: { size: { w: 1, h: 1 }, tone: 'c', text: '3' },
} as const;

type Id = keyof typeof TILES;

export function App() {
  const [order, setOrder] = useState(Object.keys(TILES) as Id[]);
  const [sizes, setSizes] = useState<Sizes>({});
  const [editing, setEditing] = useState(true);
  const [gap, setGap] = useState(12);

  return (
    <>
      <div style={{ maxWidth: 320, marginBottom: 16 }}>
        <Switch checked={editing} onChange={(event) => setEditing(event.target.checked)}>
          Editing
        </Switch>
        <Field label="Gap">
          <Slider
            max={32}
            value={gap}
            onChange={(event) => setGap(event.target.valueAsNumber)}
            format={(value) => `${value} px`}
          />
        </Field>
      </div>
      <Wall
        cols={6}
        gap={gap}
        editing={editing}
        order={order}
        onOrderChange={setOrder}
        sizes={sizes}
        onSizesChange={setSizes}
      >
        {(id) => (
          <Tile id={id} size={TILES[id].size} tone={TILES[id].tone}>
            {TILES[id].text}
          </Tile>
        )}
      </Wall>
      <p>React state: {order.join(', ')}</p>
    </>
  );
}
