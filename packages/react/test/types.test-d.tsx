import { expectTypeOf } from 'vitest';
import type { ReactNode } from 'react';
import { extendTheme, masonry } from '@tiles-kit/themes';
import { Bars, Button, Dialog, ListRow, Tabs, Theme, Tile, Wall } from '../src/index';
import type {
  ButtonProps,
  DialogApi,
  FieldApi,
  ListRowButtonProps,
  ListRowLinkProps,
  RadioProps,
  Sizes,
  SwitchProps,
  TabsProps,
  ThemeProps,
  TileProps,
  WallApi,
  WallProps,
} from '../src/index';

type Room = 'hall' | 'study';
type Child = (id: Room) => ReactNode;
const order: readonly Room[] = ['hall', 'study'];
const Link = ({ href, children }: { href: string; prefetch?: boolean; children?: ReactNode }) => (
  <a href={href}>{children}</a>
);

expectTypeOf<{ order: readonly Room[]; children: Child }>().toExtend<WallProps<Room>>();
expectTypeOf<{ order: readonly Room[]; children: ReactNode }>().not.toExtend<WallProps<Room>>();
expectTypeOf<{ children: Child }>().not.toExtend<WallProps<Room>>();
expectTypeOf<{ children: ReactNode }>().toExtend<WallProps<Room>>();
expectTypeOf<WallProps>().not.toHaveProperty('tiles');
expectTypeOf<WallApi>().not.toHaveProperty('destroy');
expectTypeOf<ReturnType<WallApi['open']>>().toEqualTypeOf<void>();
expectTypeOf<ReturnType<WallApi['refresh']>>().toEqualTypeOf<void>();
expectTypeOf<FieldApi>().not.toHaveProperty('destroy');
expectTypeOf<DialogApi>().not.toHaveProperty('destroy');

expectTypeOf<{
  id: string;
  size: { w: number; h: number; upTo: { 4: { w: number; h: number } } };
}>().toExtend<TileProps>();
expectTypeOf<{ id: string; size: string }>().not.toExtend<TileProps>();
expectTypeOf<{ id: string; size: { w: number } }>().not.toExtend<TileProps>();
expectTypeOf<{ id: string; material: 'glas' }>().not.toExtend<TileProps>();
expectTypeOf<{ theme: string }>().not.toExtend<ThemeProps>();

expectTypeOf<SwitchProps>().not.toHaveProperty('indeterminate');
expectTypeOf<RadioProps>().not.toHaveProperty('indeterminate');
expectTypeOf<{ hint: string }>().not.toExtend<SwitchProps>();
expectTypeOf<{ hint: string; children: string }>().toExtend<SwitchProps>();

expectTypeOf<{ children: string; href: string; disabled: boolean }>().not.toExtend<ListRowLinkProps>();
expectTypeOf<{ children: string; onClick: () => void; disabled: boolean }>().toExtend<ListRowButtonProps>();
expectTypeOf<{ as: typeof Link }>().not.toExtend<ButtonProps<typeof Link>>();
expectTypeOf<{ as: typeof Link; href: string }>().toExtend<ButtonProps<typeof Link>>();

type RoomTab = { id: Room; label: string; content: string };
expectTypeOf<{ items: RoomTab[]; label: string; selected: 'hall' }>().toExtend<TabsProps<Room>>();
expectTypeOf<{ items: RoomTab[]; label: string; selected: 'attic' }>().not.toExtend<TabsProps<Room>>();

const mine = extendTheme(masonry, { name: 'mine', wall: { gap: 6 } });
const tabs: RoomTab[] = [];

export const page = (
  <Theme theme={mine} mode="dark" page nonce="n">
    <Wall
      cols={6}
      breaks={{ 0: 2, 700: 6 }}
      order={order}
      sizes={{ hall: { w: 2, h: 2 } }}
      onOrderChange={(next) => expectTypeOf(next).toEqualTypeOf<Room[]>()}
      onSizesChange={(next) => expectTypeOf(next).toEqualTypeOf<Sizes>()}
      opened="hall"
      onOpenedChange={(id) => expectTypeOf(id).toEqualTypeOf<Room | null>()}
    >
      {(id) => {
        expectTypeOf(id).toEqualTypeOf<Room>();
        return <Tile id={id} size={{ w: 3, h: 2, upTo: { 4: { w: 2, h: 2 } } }} cut={{ br: { w: 1, h: 1 } }} />;
      }}
    </Wall>
    <Wall<Room> onOpenedChange={(id) => expectTypeOf(id).toEqualTypeOf<Room | null>()}>
      <Tile id="hall" material="glass" onPress={({ currentTarget }) => currentTarget.type} />
    </Wall>
    <Tabs items={tabs} label="Rooms" onSelectedChange={(id) => expectTypeOf(id).toEqualTypeOf<Room>()} />
    <Bars
      label="Steps"
      data={[{ label: 'Mon', value: 1, date: 'x' }]}
      onSelect={({ date }) => expectTypeOf(date).toBeString()}
    />
    <Button as={Link} href="/new" prefetch look="hot">
      New
    </Button>
    <Button onClick={(event) => event.currentTarget.formNoValidate} />
    <ListRow as={Link} href="/hall" prefetch>
      Hall
    </ListRow>
    <ListRow onClick={(event) => event.currentTarget.form}>Study</ListRow>
    <Dialog open onClose={() => {}} onSubmit={(event) => new FormData(event.target)} />
  </Theme>
);
