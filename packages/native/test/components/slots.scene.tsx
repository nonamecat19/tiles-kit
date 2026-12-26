import { useState } from 'react';
import { View } from 'react-native';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Dialog,
  Disclosure,
  Empty,
  Header,
  List,
  ListRow,
  Loading,
  Menu,
  MenuItem,
  Notice,
  Notifications,
  Progress,
  Row,
  Select,
  Stat,
  Switch,
  useNotifications,
} from '../../src/components/index';
import { mount } from './mount';

const TONES = ['a', 'b', 'c', 'd'] as const;
const LOOKS = ['soft', 'line', 'plain'] as const;

const Strings = () => (
  <>
    {TONES.map((tone) => (
      <Card key={tone} tone={tone} title={`Card ${tone}`} actions="Card action" testID={`card-${tone}`}>
        Body {tone}
      </Card>
    ))}
    <Card testID="card">Plain body</Card>
    <Loading label="Wait">Loading words</Loading>
    <List>
      <ListRow icon="R" actions="Row action">
        Row
      </ListRow>
    </List>
    <Empty title="Empty" icon="E" actions="Empty action" />
    <Stat caption="Stat" value="1" icon="S" />
    <Notice title="Notice" actions="Notice action" />
    <Header title="Header" start="H" actions="Header action" />
    <Disclosure title="Disclosure" icon="D" />
    <Row>
      <Chip icon="C">Chip</Chip>
      <Avatar icon="A" testID="avatar" />
    </Row>
    <Select options={[{ value: 'one', label: 'One', icon: 'O' }]} defaultValue="one" aria-label="Select" />
    <Menu label="Menu" look="float" trigger={<Button>Open menu</Button>}>
      <MenuItem icon="M">Item</MenuItem>
    </Menu>
    <Dialog open={false} onClose={() => {}} actions="Dialog action" />
  </>
);

const Tones = () => (
  <>
    <Row wrap>
      {LOOKS.map((look) => (
        <Button key={look} tone="a" look={look}>{`Button ${look}`}</Button>
      ))}
      {LOOKS.map((look) => (
        <Badge key={look} tone="a" look={look}>{`Badge ${look}`}</Badge>
      ))}
    </Row>
    {TONES.map((tone) => (
      <Row key={tone} wrap>
        <Badge tone={tone} testID={`badge-${tone}`}>
          {tone}
        </Badge>
        <Chip tone={tone} testID={`chip-${tone}`}>
          Tone
        </Chip>
        <Avatar tone={tone} name="Ann Lee" square testID={`avatar-${tone}`} />
      </Row>
    ))}
  </>
);

const Switches = () => (
  <>
    <Switch defaultChecked testID="on">
      On
    </Switch>
    <Switch testID="off">Off</Switch>
  </>
);

function Opened() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)}>Go</Button>
      {isOpen && (
        <Dialog open title="Late" onClose={() => setOpen(false)}>
          Body
        </Dialog>
      )}
    </>
  );
}

const First = () => (
  <Dialog open title="First" onClose={() => {}}>
    Body
  </Dialog>
);

function Notify() {
  const { show } = useNotifications();
  return <Button onPress={() => show({ title: 'Saved', kind: 'done' })}>Notify</Button>;
}

const Sides = () => (
  <Notifications>
    <List>
      <ListRow current testID="row" onPress={() => {}}>
        Bank
      </ListRow>
    </List>
    <Progress label="Budget" value={40} testID="bar" />
    <View testID="end" style={{ borderEndWidth: 3, borderStyle: 'solid', height: 10 }} />
    <Notify />
  </Notifications>
);

mount({ strings: Strings, tones: Tones, switches: Switches, opened: Opened, first: First, sides: Sides });
