import { useState } from 'react';
import { ScrollView, TextInput } from 'react-native';
import {
  Button,
  Confirm,
  Dialog,
  DialogClose,
  ListRow,
  Menu,
  MenuCheck,
  MenuGroup,
  MenuItem,
  MenuRadio,
  Notifications,
  Row,
  Sheet,
  Stack,
  Text,
  useNotifications,
} from '../../src/components/index';
import type { NotificationHandle, NotificationPlace } from '../../src/components/index';
import { log, mount } from './mount';

const Lines = ({ count }: { count: number }) => (
  <Stack gap="s">
    {Array.from({ length: count }, (_, i) => (
      <Text key={i}>Line {i}</Text>
    ))}
  </Stack>
);

type Kind = 'plain' | 'input' | 'locked' | 'firm' | 'long' | 'bottom' | 'start' | 'end' | 'confirm' | 'busy';
const KINDS: readonly Kind[] = [
  'plain',
  'input',
  'locked',
  'firm',
  'long',
  'bottom',
  'start',
  'end',
  'confirm',
  'busy',
];

function Dialogs() {
  const [open, setOpen] = useState<Kind | null>(null);
  const [inner, setInner] = useState(false);
  const props = (kind: Kind) => ({
    open: open === kind,
    onClose: (value: string) => {
      log(`${kind} ${value || 'closed'}`);
      setOpen(null);
    },
    onClosed: () => log(`${kind} gone`),
  });
  const insets = { top: 10, bottom: 20 };
  return (
    <>
      <Row wrap>
        {KINDS.map((kind) => (
          <Button key={kind} onPress={() => setOpen(kind)}>
            {`Open ${kind}`}
          </Button>
        ))}
      </Row>
      <Dialog
        {...props('plain')}
        title="Delete the note"
        closeLabel="Close"
        testID="plain"
        actions={
          <>
            <DialogClose>Cancel</DialogClose>
            <DialogClose look="hot" value="delete">
              Delete
            </DialogClose>
          </>
        }
      >
        It cannot be returned
        <Button onPress={() => setInner(true)}>Inner</Button>
        <Dialog open={inner} onClose={() => setInner(false)} title="Inner dialog" closeLabel="Close inner" />
      </Dialog>
      <Dialog {...props('input')} aria-label="Rename" tone="a">
        <TextInput autoFocus aria-label="Name" />
        <DialogClose>Done</DialogClose>
      </Dialog>
      <Dialog {...props('locked')} title="Locked" locked>
        <DialogClose>Leave</DialogClose>
      </Dialog>
      <Dialog {...props('firm')} title="Firm" dismiss={false}>
        <DialogClose>Leave</DialogClose>
      </Dialog>
      <Dialog {...props('long')} title="Long" testID="long" actions={<DialogClose>Last</DialogClose>}>
        <Lines count={60} />
      </Dialog>
      <Sheet {...props('bottom')} title="Bottom" testID="bottom" insets={insets}>
        <ListRow onPress={() => {}}>Row</ListRow>
      </Sheet>
      <Sheet {...props('start')} title="Start" side="start" testID="start" scroll={false} insets={insets}>
        <ScrollView>
          <Lines count={60} />
        </ScrollView>
      </Sheet>
      <Sheet {...props('end')} title="End" side="end" testID="end" insets={insets} actions={<Button>Save</Button>} />
      <Confirm
        open={open === 'confirm'}
        title="Leave the family?"
        danger
        confirmLabel="Leave"
        onConfirm={() => {
          log('confirmed');
          setOpen(null);
        }}
        onCancel={() => {
          log('canceled');
          setOpen(null);
        }}
      >
        You will lose access
      </Confirm>
      <Confirm open={open === 'busy'} title="Wait" busy onConfirm={() => log('no')} onCancel={() => log('no')} />
    </>
  );
}

function Flights() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button testID="source" style={{ alignSelf: 'flex-start' }} onPress={() => setOpen(true)}>
        Grow
      </Button>
      <Dialog open={open} onClose={close} onClosed={() => log('gone')} title="Grown" testID="grown">
        <DialogClose>Shrink</DialogClose>
      </Dialog>
    </>
  );
}

function Menus() {
  const [done, setDone] = useState(false);
  const [sort, setSort] = useState('name');
  const [dialog, setDialog] = useState(false);
  const items = (
    <>
      <MenuItem onPress={() => log('open')}>Open</MenuItem>
      <MenuItem note="To the family" onPress={() => setDialog(true)}>
        Share
      </MenuItem>
      <MenuItem disabled onPress={() => log('off')}>
        Print
      </MenuItem>
      <MenuItem danger end="Del" onPress={() => log('delete')}>
        Delete
      </MenuItem>
      <MenuCheck checked={done} onValueChange={setDone}>
        Show done
      </MenuCheck>
      <MenuGroup label="Sort">
        <MenuRadio checked={sort === 'name'} onPress={() => setSort('name')}>
          By name
        </MenuRadio>
        <MenuRadio checked={sort === 'date'} onPress={() => setSort('date')}>
          By date
        </MenuRadio>
      </MenuGroup>
    </>
  );
  return (
    <>
      <Row justify="between">
        <Menu label="Note" trigger={<Button>Actions</Button>} onOpenChange={(open) => log(`menu ${open}`)}>
          {items}
        </Menu>
        <Menu label="Right" align="end" look="float" trigger={<Button>Right</Button>}>
          {items}
        </Menu>
      </Row>
      <Text testID="state">{`${done} ${sort}`}</Text>
      <Dialog open={dialog} onClose={() => setDialog(false)} title="Share it" closeLabel="Close" />
      <Row style={{ marginTop: 'auto' }}>
        <Menu label="Low" look="float" trigger={<Button>Low</Button>}>
          {items}
        </Menu>
      </Row>
    </>
  );
}

let last: NotificationHandle | undefined;

function Buttons() {
  const { show, clear, focus } = useNotifications();
  const [open, setOpen] = useState(false);
  const onClose = (reason: string) => log(reason);
  return (
    <>
      <Row wrap>
        <Button onPress={() => (last = show({ title: 'Saved', kind: 'done', text: 'All is in place', onClose }))}>
          Save
        </Button>
        <Button
          onPress={() =>
            show({
              title: 'Deleted',
              kind: 'error',
              urgent: true,
              tone: 'b',
              actions: [{ text: 'Undo', onPress: () => log('undo') }],
              onClose,
            })
          }
        >
          Delete
        </Button>
        <Button onPress={() => show({ title: 'Quick', duration: 400, onClose })}>Quick</Button>
        <Button onPress={() => last?.update({ title: 'Saved twice' })}>Update</Button>
        <Button onPress={clear}>Clear</Button>
        <Button onPress={focus}>Focus</Button>
        <Button onPress={() => setOpen(true)}>Dialog</Button>
      </Row>
      <Dialog open={open} onClose={() => setOpen(false)} title="Over" closeLabel="Close dialog">
        <Button onPress={() => show({ title: 'Inside', onClose })}>Notify</Button>
      </Dialog>
    </>
  );
}

const Toasts = ({ place }: { place?: NotificationPlace }) => (
  <Notifications place={place} max={2} insets={{ bottom: 30, top: 30 }}>
    <Buttons />
  </Notifications>
);

mount({
  flights: Flights,
  dialogs: Dialogs,
  menus: Menus,
  toasts: () => <Toasts />,
  top: () => <Toasts place="top" />,
});
