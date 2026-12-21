import { useState } from 'react';
import { RefreshControl } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Disclosure,
  Dot,
  Empty,
  Header,
  Icon,
  List,
  ListRow,
  ListTask,
  Loading,
  Notice,
  Progress,
  Ring,
  Row,
  Screen,
  Skeleton,
  Spinner,
  Stat,
  Tabs,
  Text,
} from '../../src/components/index';
import { log, mount } from './mount';

const TONES = ['a', 'b', 'c', 'd'] as const;
const KINDS = ['info', 'done', 'warning', 'error'] as const;
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const Star = () => (
  <Icon>
    <Svg viewBox="0 0 24 24">
      <Path d="M12 3l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1Z" />
    </Svg>
  </Icon>
);

function Marks() {
  return (
    <>
      <Header
        level={1}
        title="Accounts"
        note="Updated today"
        start={
          <Button look="plain" icon aria-label="Back">
            <Star />
          </Button>
        }
        actions={<Button scale="s">Add</Button>}
      />
      <Row wrap>
        <Badge>12</Badge>
        <Badge look="hot">New</Badge>
        <Badge look="soft">Soft</Badge>
        <Badge look="line">Line</Badge>
        <Badge look="plain">Plain</Badge>
        {KINDS.map((kind) => (
          <Badge key={kind} kind={kind} look="soft">
            {kind}
          </Badge>
        ))}
        {TONES.map((tone) => (
          <Badge key={tone} tone={tone} scale="l">
            Tone {tone}
          </Badge>
        ))}
        {KINDS.map((kind) => (
          <Dot key={kind} kind={kind} label={`Dot ${kind}`} />
        ))}
      </Row>
      <Row wrap>
        {TONES.map((tone) => (
          <Avatar key={tone} tone={tone} name={`Ann ${tone}`} />
        ))}
        <Avatar name="Olha Petrenko" scale="l" square />
        <Avatar name="Photo" src={PIXEL} testID="photo" />
        <Avatar name="Lost Photo" src="data:image/png;base64,AAAA" testID="lost" />
        <Avatar icon={<Star />} testID="silent" />
      </Row>
      {TONES.map((tone) => (
        <Card key={tone} tone={tone}>
          <Row wrap align="start">
            <Stat caption="Left" value="1 284.50" delta="4%" trend="up" icon={<Star />} style={{ flexGrow: 1 }} />
            <Stat caption="Spent" value="96" delta="12" trend="down" scale="s" />
            <Badge>5</Badge>
          </Row>
          <Progress label="Food" value={40} />
          <Notice kind="done" title="Saved">
            All changes are in place
          </Notice>
        </Card>
      ))}
    </>
  );
}

function Messages() {
  return (
    <>
      {KINDS.map((kind) => (
        <Notice key={kind} kind={kind} title={`Title ${kind}`} actions={<Button scale="s">Retry</Button>}>
          Some longer words about it
        </Notice>
      ))}
      <Notice tone="b">Only text</Notice>
      <Empty title="No notes" level={3} icon={<Star />} actions={<Button>Write one</Button>}>
        They will be shown here
      </Empty>
      <Row wrap>
        <Spinner label="Loading notes" />
        <Spinner label="Small" scale="s" />
        <Spinner label="Hidden words" hideLabel scale="l" />
      </Row>
      <Loading label="Loading accounts" testID="loading" />
      <Row>
        <Skeleton shape="circle" testID="bone" />
        <Skeleton shape="block" style={{ flexGrow: 1 }} />
      </Row>
    </>
  );
}

function Data() {
  const [value, setValue] = useState<number | null>(25);
  return (
    <>
      <Progress label="Budget" value={value} testID="bar" waiting="Counting" />
      <Progress label="Steps" value={3} max={5} format={(now, max) => `${now} of ${max}`} scale="l" testID="steps" />
      <Progress label="Waiting" value={null} scale="s" testID="waiting" />
      <Row wrap>
        <Ring label="Goal" value={value} />
        <Ring label="Full" value={100} scale="s" />
        <Ring label="Big" value={70} scale="l" />
        <Ring label="Unknown" value={null} />
      </Row>
      <Row>
        <Button onPress={() => setValue(80)}>More</Button>
        <Button onPress={() => setValue(null)}>Unknown</Button>
        <Button busy testID="busy">
          Busy
        </Button>
      </Row>
    </>
  );
}

function Lists() {
  const [done, setDone] = useState(false);
  return (
    <>
      <List testID="list">
        <ListRow icon={<Star />} note="Card" end="284.50" onPress={() => log('bank')} current>
          Bank
        </ListRow>
        <ListRow
          onPress={() => log('cash')}
          actions={
            <Button look="plain" scale="s" icon aria-label="More about cash" onPress={() => log('more')}>
              <Star />
            </Button>
          }
        >
          Cash
        </ListRow>
        <ListRow onPress={() => log('closed')} disabled>
          Closed
        </ListRow>
        <ListTask checked={done} onValueChange={setDone} note="Today">
          Buy milk
        </ListTask>
        <ListTask defaultChecked>Call home</ListTask>
        <ListTask indeterminate>Some of them</ListTask>
      </List>
      <List look="cards">
        <ListRow note="A note">First</ListRow>
        <ListRow end="2">Second</ListRow>
      </List>
      <List empty="Nothing yet">{null}</List>
      <Disclosure title="Details" note="3" onOpenChange={(open) => log(`details ${open}`)}>
        Hidden words
      </Disclosure>
      <Disclosure title="Card details" look="cards" defaultOpen>
        Shown words
      </Disclosure>
      <Disclosure title="Toned" tone="b" defaultOpen>
        Shown words
      </Disclosure>
    </>
  );
}

const TABS = [
  { id: 'day', label: 'Day', content: 'Day panel' },
  { id: 'week', label: 'Week', content: 'Week panel' },
  { id: 'off', label: 'Off', content: 'Off panel', disabled: true },
  { id: 'year', label: 'Year', content: 'Year panel' },
] as const;

function TabScene() {
  return (
    <>
      <Tabs label="Period" items={TABS} onSelectedChange={(id) => log(id)} />
      <Tabs label="Manual" items={TABS} look="line" manual defaultSelected="week" />
      <Card tone="a">
        <Tabs label="In a card" items={TABS} scale="s" />
      </Card>
    </>
  );
}

const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän saves the whole family budget for the next month';

const Long = () => (
  <>
    <Header title={LONG} note={LONG} actions={<Button>{LONG}</Button>} />
    <Badge kind="info">{LONG}</Badge>
    <Row>
      <Badge>{LONG}</Badge>
      <Badge>1</Badge>
    </Row>
    <Stat caption={LONG} value="1 000 000 000 000.00" delta={LONG} trend="up" icon={<Star />} />
    <Notice title={LONG}>{LONG}</Notice>
    <Spinner label={LONG} />
    <Progress label={LONG} value={4} />
    <List>
      <ListRow icon={<Star />} note={LONG} end={LONG} onPress={() => {}}>
        {LONG}
      </ListRow>
    </List>
    <Disclosure title={LONG} note={LONG} />
    <Empty title={LONG}>{LONG}</Empty>
  </>
);

const Page = () => (
  <Screen
    testID="screen"
    insets={{ top: 30, bottom: 24 }}
    header={<Header title="Page" />}
    footer={<Button wide>Save</Button>}
    refreshControl={<RefreshControl refreshing={false} />}
  >
    {Array.from({ length: 40 }, (_, i) => (
      <Text key={i}>Line {i}</Text>
    ))}
  </Screen>
);

mount({ marks: Marks, messages: Messages, data: Data, lists: Lists, tabs: TabScene, long: Long, page: Page });
