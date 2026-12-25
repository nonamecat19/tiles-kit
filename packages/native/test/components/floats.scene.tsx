import { useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import {
  Button,
  Card,
  DialogClose,
  Field,
  Input,
  Kbd,
  ListRow,
  Menu,
  MenuItem,
  Popover,
  Pressable,
  Row,
  Sheet,
  Stack,
  Text,
  Tooltip,
} from '../../src/components/index';
import type { FloatApi, FloatSide } from '../../src/components/index';
import { log, mount } from './mount';

const SIDES: readonly FloatSide[] = ['top', 'bottom', 'start', 'end'];
const middle = { marginTop: 180, marginBottom: 180, alignSelf: 'center' } as const;

const Popovers = () => (
  <>
    <Row wrap style={middle}>
      {SIDES.map((side) => (
        <Popover
          key={side}
          title={`At ${side}`}
          side={side}
          scale="s"
          testID={side}
          trigger={<Button onPress={() => log(`press ${side}`)}>{`Open ${side}`}</Button>}
          onOpenChange={(open) => log(`${side} ${open}`)}
        >
          Some words
          <DialogClose>Done</DialogClose>
        </Popover>
      ))}
    </Row>
    <Popover title="Tall" testID="tall" trigger={<Button>Open tall</Button>}>
      <Stack>
        {Array.from({ length: 60 }, (_, i) => (
          <Text key={i}>Line {i}</Text>
        ))}
      </Stack>
    </Popover>
  </>
);

function Points() {
  const popover = useRef<FloatApi>(null);
  const menu = useRef<FloatApi>(null);
  const place = useRef<Parameters<FloatApi['open']>[0]>(null);
  return (
    <>
      <Row>
        <Button onPress={() => popover.current?.open({ x: 300, y: 300 })}>At a point</Button>
        <Button onPress={() => popover.current?.open(place.current)}>At the card</Button>
        <Button onPress={() => log(String(popover.current?.isOpen))}>Ask</Button>
      </Row>
      <Pressable
        ref={(node) => {
          place.current = node;
        }}
        testID="place"
        onLongPress={(event) => menu.current?.open({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY })}
        style={{ marginTop: 200, width: 200, height: 60 }}
      >
        <Text>Hold me</Text>
      </Pressable>
      <Popover api={popover} title="Free" align="start" testID="free">
        <Button onPress={() => popover.current?.close()}>Close it</Button>
      </Popover>
      <Menu api={menu} label="Context" look="float">
        <MenuItem onPress={() => log('copy')}>Copy</MenuItem>
        <MenuItem>Paste</MenuItem>
      </Menu>
    </>
  );
}

const Tips = ({ tone }: { tone?: 'a' | 'b' | 'c' | 'd' }) => (
  <>
    <Row wrap style={middle}>
      {SIDES.map((side) => (
        <Tooltip key={side} text={`Tip at ${side}`} side={side} testID={`tip-${side}`} {...(tone && { tone })}>
          <Button onPress={() => log(`press ${side}`)}>{`Go ${side}`}</Button>
        </Tooltip>
      ))}
    </Row>
    <Row>
      <Tooltip label text="Save the note" testID="tip-name">
        <Button icon>S</Button>
      </Tooltip>
      <Tooltip text={<Text>With a key</Text>} delay={0} testID="tip-fast">
        <Button accessibilityHint="Own hint" onLongPress={() => log('long')}>
          Fast
        </Button>
      </Tooltip>
    </Row>
    <Text testID="words">Words</Text>
  </>
);

function Nested() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)}>Open sheet</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Nested" testID="sheet">
        <Tooltip text="Inside the sheet" delay={0} testID="tip">
          <Button>Inner</Button>
        </Tooltip>
      </Sheet>
    </>
  );
}

const SHEETS = ['bottom', 'start', 'end', 'locked', 'fixed', 'stays'] as const;

function Swipes() {
  const [open, setOpen] = useState<(typeof SHEETS)[number] | null>(null);
  const props = (kind: (typeof SHEETS)[number]) => ({
    open: open === kind,
    testID: kind,
    title: `Sheet ${kind}`,
    onClose: () => {
      log(`close ${kind}`);
      if (kind !== 'stays') setOpen(null);
    },
  });
  const lines = Array.from({ length: 60 }, (_, i) => <ListRow key={i}>{`Line ${i}`}</ListRow>);
  return (
    <>
      <Row wrap>
        {SHEETS.map((kind) => (
          <Button key={kind} onPress={() => setOpen(kind)}>{`Open ${kind}`}</Button>
        ))}
      </Row>
      <Sheet {...props('bottom')}>{lines}</Sheet>
      <Sheet {...props('start')} side="start">
        Start
      </Sheet>
      <Sheet {...props('end')} side="end" scroll={false}>
        <ScrollView>{lines}</ScrollView>
      </Sheet>
      <Sheet {...props('locked')} locked>
        <DialogClose>Leave</DialogClose>
        <Button onPress={() => setOpen(null)}>Out</Button>
      </Sheet>
      <Sheet {...props('fixed')} swipe={false}>
        Fixed
      </Sheet>
      <Sheet {...props('stays')}>Stays</Sheet>
    </>
  );
}

const Themed = () => (
  <>
    <Popover title="Heading" testID="popover" trigger={<Button>Open</Button>}>
      <Text>Words with</Text>
      <Kbd>Ctrl</Kbd>
      <Text muted>Muted words</Text>
      <Field label="Name" hint="A hint">
        <Input placeholder="Ann" />
      </Field>
    </Popover>
    <Card>
      <Tooltip text="Dark words" delay={0}>
        <Button>Tip</Button>
      </Tooltip>
    </Card>
    <Tooltip text="Toned words" tone="b" side="bottom" delay={0} style={{ minWidth: 200 }}>
      <Button>Toned</Button>
    </Tooltip>
  </>
);

mount({
  popovers: Popovers,
  points: Points,
  tips: () => <Tips />,
  nested: Nested,
  swipes: Swipes,
  themed: Themed,
});
