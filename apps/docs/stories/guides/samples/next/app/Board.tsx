'use client';

import { useState } from 'react';
import { Tile, Wall } from '@tiles-kit/react';
import type { Sizes, TileSize } from '@tiles-kit/react';

export interface Item {
  id: string;
  size: TileSize;
  text: string;
}

export function Board({ tiles }: { tiles: Item[] }) {
  const [order, setOrder] = useState(tiles.map((tile) => tile.id));
  const [sizes, setSizes] = useState<Sizes>({});
  const byId = new Map(tiles.map((tile) => [tile.id, tile]));

  return (
    <Wall editing order={order} onOrderChange={setOrder} sizes={sizes} onSizesChange={setSizes}>
      {(id) => (
        <Tile id={id} size={byId.get(id)?.size} tone="c">
          {byId.get(id)?.text}
        </Tile>
      )}
    </Wall>
  );
}
