import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Header,
  Heading,
  Icon,
  List,
  ListRow,
  ListTask,
  Menu,
  MenuItem,
  Notifications,
  Pressable,
  Progress,
  Ring,
  Row,
  Screen,
  Sheet,
  Stack,
  Tabs,
  Text,
  Theme,
  Tile,
  Wall,
  WallError,
  useNotifications,
  useTheme,
} from '@tiles-kit/native/components';
import type { ButtonProps, ThemeState, WallApi } from '@tiles-kit/native/components';
import { masonry } from '@tiles-kit/themes';

export const read = (state: ThemeState): string => state.skin.ink;
export const own: ButtonProps = { look: 'hot', onPress: () => {}, testID: 'pay' };
export const Ground = () => <View style={{ backgroundColor: useTheme('b').ink }} />;
export const page = (
  <Theme theme={masonry} mode="system" page>
    <Card tone="a" title="Bank" gap="s" onPress={() => {}} current>
      <Heading level={2}>Budget</Heading>
      <Row justify="between">
        <Text muted scale="s" numberOfLines={1}>
          Left
        </Text>
        <Button {...own}>Pay</Button>
      </Row>
      <Icon label="Star">{({ size }) => <View style={{ width: size }} />}</Icon>
      <Pressable role="checkbox" aria-checked>
        {({ pressed }) => <Text>{pressed ? 'down' : 'up'}</Text>}
      </Pressable>
      <Stack pad={4} />
    </Card>
  </Theme>
);

const TABS = [{ id: 'day', label: 'Day', content: 'Today' }] as const;
const Bell = () => {
  const notify = useNotifications();
  return <Button onPress={() => notify.show({ title: 'Saved', kind: 'done' }).close()}>Save</Button>;
};
export const display = (
  <Notifications place="top" insets={{ top: 24 }}>
    <Screen header={<Header title="Page" />} insets={{ bottom: 24 }}>
      <Badge kind="done">Paid</Badge>
      <Button kind="error">Delete</Button>
      <Avatar name="Ann Lee" src="https://example.com/a.png" />
      <Progress label="Food" value={null} />
      <Tabs label="Period" items={TABS} onSelectedChange={(id: 'day') => id} />
      <List empty="Nothing">
        <ListRow end="1" onPress={() => {}}>
          Row
        </ListRow>
        <ListTask checked onValueChange={(on: boolean) => on}>
          Task
        </ListTask>
      </List>
      <Menu label="Note" trigger={<Button>More</Button>}>
        <MenuItem danger onPress={() => {}}>
          Delete
        </MenuItem>
      </Menu>
      <Sheet open={false} onClose={(value: string) => value} title="Filter" />
      <Bell />
    </Screen>
  </Notifications>
);

type Id = 'clock' | 'alarm' | 'notes';
const SIZES = { clock: { w: 2, h: 2 }, alarm: undefined, notes: { w: 2, h: 1, upTo: { 4: { w: 4, h: 1 } } } } as const;
export function Home() {
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const wall = useRef<WallApi<Id>>(null);
  const [order, setOrder] = useState<readonly Id[]>(['clock', 'alarm', 'notes']);
  const [opened, setOpened] = useState<Id | null>(null);
  return (
    <ScrollView ref={scroller}>
      <Wall
        order={order}
        onOrderChange={(next) => setOrder(next)}
        opened={opened}
        onOpenedChange={setOpened}
        onRest={() => wall.current?.save().order}
        onError={(error) => error instanceof WallError && error.code}
        api={wall}
        scroller={scroller}
        editing
        cols={4}
        gap={8}
        labels={{ hint: 'Move with the arrow keys' }}
      >
        {(id) => (
          <Tile
            id={id}
            size={SIZES[id]}
            slot={id === 'alarm' ? 'clock' : undefined}
            cut={id === 'clock' ? { br: { w: 1, h: 1 } } : undefined}
            tone={id === 'notes' ? undefined : 'a'}
            material={id === 'notes' ? 'glass' : undefined}
            label={id}
            onPress={() => wall.current?.open(id)}
          >
            <Text>{id}</Text>
          </Tile>
        )}
      </Wall>
      <Wall layout="rail">
        <Tile id="one">One</Tile>
      </Wall>
    </ScrollView>
  );
}

// @ts-expect-error
export const material = <Tile id="one" material="wood" />;
// @ts-expect-error
export const look = <Button look="cold">Save</Button>;
// @ts-expect-error
export const kind = <Button kind="info">Save</Button>;
// @ts-expect-error
export const bar = <Progress label="Food" value={1} kind="info" />;
// @ts-expect-error
export const ring = <Ring label="Food" value={1} kind="info" />;
// @ts-expect-error
export const tone = <Card tone="z" />;
// @ts-expect-error
export const theme = <Theme theme="masonry" />;
// @ts-expect-error
export const tab = <Tabs label="Period" items={TABS} selected="week" />;
// @ts-expect-error
export const menu = <Menu trigger={<Button>More</Button>} />;
// @ts-expect-error
export const card = <Card title="Bank" onPress={() => {}} actions={<Button>Edit</Button>} />;
