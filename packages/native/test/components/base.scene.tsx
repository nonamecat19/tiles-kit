import { useState } from 'react';
import { Text as Plain, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { keys, silence } from '@tiles-kit/themes';
import {
  Button,
  Card,
  Divider,
  Heading,
  Icon,
  Pressable,
  Row,
  Scope,
  Stack,
  Surface,
  Text,
  Theme,
  useTheme,
} from '../../src/components/index';
import { log, mount } from './mount';

const TONES = ['a', 'b', 'c', 'd'] as const;
const Plus = () => (
  <Icon>
    <Svg viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  </Icon>
);

function Gallery() {
  return (
    <>
      <Heading level={1}>Family budget</Heading>
      <Text>
        A plain line with <Text weight={800}>strong words</Text> and a <Text muted>quiet note</Text>.
      </Text>
      <Row wrap>
        <Button>Save</Button>
        <Button look="hot">Pay now</Button>
        <Button look="soft">Later</Button>
        <Button look="line">Edit</Button>
        <Button look="plain">Skip</Button>
        <Button icon aria-label="Add">
          <Plus />
        </Button>
      </Row>
      <Row wrap>
        {TONES.map((tone) => (
          <Button key={tone} tone={tone}>
            <Plus />
            {`Tone ${tone}`}
          </Button>
        ))}
      </Row>
      <Row wrap>
        <Button scale="s">Small</Button>
        <Button scale="l" look="hot">
          Large
        </Button>
        <Button look="soft" pressed>
          Chosen
        </Button>
        <Button look="hot" busy>
          Saving
        </Button>
        <Button disabled>Off</Button>
      </Row>
      <Row wrap align="stretch">
        {TONES.map((tone) => (
          <Card key={tone} tone={tone} style={{ width: 176 }}>
            <Heading level={3}>{`Card ${tone}`}</Heading>
            <Text muted scale="s">
              A quiet note
            </Text>
            <Divider />
            <Text num scale="l">
              1 284.50
            </Text>
            <Button look="soft" scale="s">
              Open
            </Button>
          </Card>
        ))}
      </Row>
      <Card title="Soft card" note="With a note" footer="Two days left" actions={<Button scale="s">Edit</Button>}>
        <Text>Its content</Text>
      </Card>
      <Card look="line" title="Line card" onPress={() => log('card')} current>
        <Text>Chosen</Text>
      </Card>
    </>
  );
}

function Behavior() {
  const [on, setOn] = useState(false);
  return (
    <>
      <Button onPress={() => log('save')}>Save</Button>
      <Button look="soft" pressed={on} onPress={() => setOn(!on)}>
        Toggle
      </Button>
      <Button busy onPress={() => log('busy')}>
        Busy
      </Button>
      <Button disabled onPress={() => log('off')}>
        Disabled
      </Button>
      <Button icon scale="s" aria-label="Add" testID="small" onPress={() => log('add')}>
        <Plus />
      </Button>
      <Card tone="b" onPress={() => log('card')} aria-label="Open account" testID="card">
        <Text>Account</Text>
      </Card>
      <Pressable role="checkbox" aria-checked={on} aria-label="Agree" onPress={() => log('check')} testID="check">
        <Text>Agree</Text>
      </Pressable>
      <Heading level={3}>Third level</Heading>
      <Icon label="Star">{({ size, color }) => <Plain style={{ fontSize: size / 2, color }}>*</Plain>}</Icon>
      <Divider testID="line" />
    </>
  );
}

const Ink = ({ id }: { id: string }) => {
  const { ink, tone, mode, name, inner } = useTheme();
  return <Plain testID={id}>{[name, mode, tone ?? '-', ink, inner].join('|')}</Plain>;
};

function Nesting() {
  return (
    <Theme theme={keys} mode="system">
      <Ink id="root" />
      <Card tone="a">
        <Ink id="card" />
        <Scope tone="b">
          <Ink id="scope" />
        </Scope>
        <Theme theme={silence} mode="dark">
          <Ink id="inner" />
        </Theme>
      </Card>
    </Theme>
  );
}

const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän saves the whole family budget for the next month';

const Long = () => (
  <Stack>
    <Heading>{LONG}</Heading>
    <Button testID="long">{LONG}</Button>
    <Row>
      <Button look="soft">{LONG}</Button>
      <Button icon aria-label="Add">
        <Plus />
      </Button>
    </Row>
    <Card>
      <Text>{LONG}</Text>
    </Card>
  </Stack>
);

const Corners = () => (
  <Row wrap testID="corners">
    {TONES.map((tone) => (
      <Scope key={tone} tone={tone}>
        <Sheet />
      </Scope>
    ))}
    <View />
  </Row>
);

function Sheet() {
  const { skin } = useTheme();
  return (
    <Surface
      body={skin.body}
      rim={skin.rim}
      shadow={skin.shadow}
      radius={[28, 0]}
      style={{ width: 160, height: 90, padding: 16 }}
    >
      <Text>Sheet</Text>
    </Surface>
  );
}

mount({ gallery: Gallery, behavior: Behavior, nesting: Nesting, long: Long, corners: Corners });
