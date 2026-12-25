<script lang="ts" module>
  import type { Cuts, Sizes, TileSize, WallApi } from '../../src/index';

  export interface BoardState {
    order: string[];
    tiles: Record<string, TileSize>;
    cuts: Record<string, Cuts>;
    sizes: Sizes | undefined;
    opened: string | null | undefined;
    gap: number | undefined;
    editing: boolean;
    refuse: boolean;
    round: number;
    labelled: boolean;
    tone: 'a' | 'b';
    color: string;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { Wall } from '../../src/index';
  import Card from './Card.svelte';
  import { count, log, show, useScene, keepStage } from './scene.svelte';

  let { start = {} }: { start?: Partial<BoardState> } = $props();
  const board = useScene<BoardState>({
    order: ['clock', 'mail', 'map', 'notes'],
    tiles: { clock: { w: 2, h: 2 }, mail: { w: 2, h: 1 } },
    cuts: {},
    sizes: undefined,
    opened: undefined,
    gap: 10,
    editing: true,
    refuse: false,
    round: 0,
    labelled: false,
    tone: 'a',
    color: 'red',
    ...untrack(() => start),
  });
  let layouts = $state(0);
  show({ board, change: (run: (board: BoardState) => void) => run(board) });

  const accept = <K extends keyof BoardState>(key: K, value: BoardState[K]) => {
    if (!board.refuse) board[key] = value;
  };
  let stage = $state.raw<WallApi>();
  keepStage(() => stage);
</script>

<Wall
  bind:this={stage}
  cols={4}
  gap={board.gap}
  editing={board.editing}
  bind:order={() => board.order, (next) => accept('order', next)}
  bind:sizes={() => board.sizes, (next) => accept('sizes', next)}
  bind:opened={() => board.opened, (next) => accept('opened', next)}
  onOrderChange={(next) => log(`order ${next.join()}`)}
  onSizesChange={(next) => log(`sizes ${JSON.stringify(next)}`)}
  onOpenedChange={(id) => log(`opened ${id}`)}
  onLayout={(info) => {
    count(info);
    if (board.labelled) layouts++;
  }}
  onError={(error) => log(`${error.code} ${error.message}`)}
  labels={board.labelled
    ? { tile: `tile ${board.tone}`, moved: (name) => (void layouts, `${name} moved ${board.tone}`) }
    : undefined}
  style={`width:430px;color:${board.color}`}
  data-round={board.round}
>
  {#snippet children(id)}
    <Card
      {id}
      size={board.tiles[id] && { ...board.tiles[id] }}
      cut={board.cuts[id] && { ...board.cuts[id] }}
      tone={board.tone}
      style={`color:${board.color}`}
    >
      {id}
    </Card>
  {/snippet}
</Wall>
