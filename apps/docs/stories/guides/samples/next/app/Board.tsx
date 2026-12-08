'use client';

import { useState } from 'react';
import { Tile, Wall } from '@tiles-kit/react';

interface Item {
  id: string;
  size: string;
  text: string;
}

export function Board({ tiles }: { tiles: Item[] }) {
  const [order, setOrder] = useState(tiles.map((tile) => tile.id));
  const byId = new Map(tiles.map((tile) => [tile.id, tile]));

  return (
    <Wall editing onOrder={setOrder}>
      {order.map((id) => (
        <Tile key={id} id={id} size={byId.get(id)?.size} tone="c">
          {byId.get(id)?.text}
        </Tile>
      ))}
    </Wall>
  );
}
