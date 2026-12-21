import { useState } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Confirm,
  Dot,
  Field,
  Input,
  Menu,
  MenuItem,
  Notice,
  Notifications,
  Progress,
  Ring,
  Row,
  Scope,
  Stat,
  useNotifications,
} from '../../src/components/index';
import { mount } from './mount';

const TONES = ['a', 'b', 'c', 'd'] as const;
const STATES = ['done', 'warning', 'error'] as const;
const KINDS = ['info', ...STATES] as const;
const LOOKS = ['soft', 'line', 'plain'] as const;

const Parts = ({ on }: { on: string }) => (
  <>
    <Row wrap gap="s">
      {KINDS.map((kind) => (
        <Badge key={kind} kind={kind} testID={`${on}-badge-${kind}`}>
          {kind}
        </Badge>
      ))}
      {STATES.map((kind) => (
        <Badge key={kind} kind={kind} dot={false} testID={`${on}-score-${kind}`}>
          87
        </Badge>
      ))}
      {STATES.map((kind) => (
        <Dot key={kind} kind={kind} label={`${on} ${kind}`} testID={`${on}-dot-${kind}`} />
      ))}
      {STATES.map((kind) => (
        <Dot key={kind} kind={kind} scale="s" label={`${on} small ${kind}`} testID={`${on}-small-${kind}`} />
      ))}
    </Row>
    {LOOKS.map((look) => (
      <Row key={look} wrap gap="s">
        {STATES.map((kind) => (
          <Badge key={kind} kind={kind} look={look}>
            {kind}
          </Badge>
        ))}
      </Row>
    ))}
    {([undefined, ...LOOKS] as const).map((look) => (
      <Row key={look ?? 'solid'} wrap gap="s">
        {STATES.map((kind) => (
          <Button key={kind} scale="s" look={look} kind={kind} testID={`${on}-${look ?? 'solid'}-${kind}`}>
            {kind}
          </Button>
        ))}
      </Row>
    ))}
    <Row wrap gap="s">
      {STATES.map((kind) => (
        <Button key={kind} scale="s" kind={kind} pressed testID={`${on}-pressed-${kind}`}>
          On
        </Button>
      ))}
      <Button scale="s" kind="error" busy>
        Busy
      </Button>
      <Button scale="s" kind="done" disabled>
        Off
      </Button>
    </Row>
    {KINDS.map((kind) => (
      <Notice key={kind} kind={kind} title={`Title ${kind}`} testID={`${on}-notice-${kind}`}>
        {`Words ${kind}`}
      </Notice>
    ))}
    <Row wrap>
      <Stat caption="Income" value="96" delta="up 4" trend="up" scale="s" />
      <Stat caption="Sales" value="12" delta="down 4" trend="down" scale="s" />
      <Stat caption="Spent" value="48" delta="up 9" trend="up" kind="error" scale="s" />
      <Stat caption="Visits" value="7" delta="up 1" trend="up" kind="info" scale="s" />
    </Row>
    {STATES.map((kind) => (
      <Progress key={kind} label={`${on} ${kind}`} value={60} kind={kind} />
    ))}
    <Row>
      {STATES.map((kind) => (
        <Ring key={kind} label={`${on} ring ${kind}`} value={60} kind={kind} scale="s" />
      ))}
    </Row>
    <Field label="Email" error="Write a full address">
      <Input defaultValue="ann@" />
    </Field>
  </>
);

const Column = ({ children }: { children: ReactNode }) => <View style={{ width: 330, gap: 10 }}>{children}</View>;

const Gallery = () => (
  <View style={{ flexDirection: 'row', gap: 20 }}>
    <Column>
      <Parts on="page" />
    </Column>
    {TONES.map((tone) => (
      <Column key={tone}>
        <Card tone={tone} gap="s">
          <Parts on={tone} />
        </Card>
      </Column>
    ))}
  </View>
);

const Save = () => {
  const { show } = useNotifications();
  return (
    <Button
      onPress={() => {
        for (const kind of STATES) show({ title: `It is ${kind}`, text: 'Some words', kind });
      }}
    >
      Save
    </Button>
  );
};

function Overlays() {
  const [asking, setAsking] = useState(false);
  return (
    <Notifications>
      <Row>
        <Save />
        <Button onPress={() => setAsking(true)}>Ask</Button>
        <Menu label="Note" look="float" trigger={<Button>More</Button>}>
          <MenuItem>Open</MenuItem>
          <MenuItem danger testID="delete">
            Delete
          </MenuItem>
        </Menu>
      </Row>
      <Confirm
        open={asking}
        danger
        title="Delete the note?"
        confirmLabel="Delete"
        onConfirm={() => setAsking(false)}
        onCancel={() => setAsking(false)}
      >
        It cannot be returned
      </Confirm>
    </Notifications>
  );
}

const Rules = () => (
  <>
    <Badge kind="error" look="hot" tone="a" testID="hot-badge">
      87
    </Badge>
    <Button kind="error" look="hot" testID="hot-button">
      Delete
    </Button>
    <Button kind="error" look="soft" pressed testID="chosen">
      Chosen
    </Button>
    <Button kind="error" look="plain" icon aria-label="Icon" testID="icon">
      <Dot label="x" />
    </Button>
    <Scope tone="b">
      <Button kind="done" look="plain" testID="plain">
        Paid
      </Button>
    </Scope>
  </>
);

mount({ gallery: Gallery, overlays: Overlays, rules: Rules });
