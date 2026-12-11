import { useState } from 'react';
import { Field, Slider, Switch, Tile, Wall } from '@tiles-kit/react';

const TILES = {
  clock: { size: '3x2', tone: 'a', text: '14:05' },
  mail: { size: '2x1', tone: 'b', text: '7 messages' },
  map: { size: '1x1', tone: 'c', text: 'Map' },
  tasks: { size: '2x1', tone: 'd', text: '4 tasks' },
  notes: { size: '1x1', tone: 'c', text: '3' },
} as const;

type Id = keyof typeof TILES;

export function App() {
  const [order, setOrder] = useState(Object.keys(TILES) as Id[]);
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
      <Wall options={{ cols: 6, gap }} editing={editing} onOrder={(next) => setOrder(next as Id[])}>
        {order.map((id) => (
          <Tile key={id} id={id} size={TILES[id].size} tone={TILES[id].tone}>
            {TILES[id].text}
          </Tile>
        ))}
      </Wall>
      <p>React state: {order.join(', ')}</p>
    </>
  );
}
