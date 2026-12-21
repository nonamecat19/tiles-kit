import {
  Badge,
  Button,
  Card,
  Field,
  Menu,
  MenuItem,
  Notice,
  Rating,
  Ring,
  Row,
  Select,
  Slider,
  Stepper,
  Tabs,
  Text,
} from '../../src/components/index';
import { log, mount } from './mount';

const count = 3;

const Pieces = () => (
  <>
    <Row>
      <Button testID="joined">Delete {count} items</Button>
      <Button testID="whole">{`Delete ${count} items`}</Button>
    </Row>
    <Row>
      <Button busy testID="busy">
        {null}
        Save
      </Button>
      <Button testID="still">Save</Button>
    </Row>
    <Button testID="fragment">
      <>
        Fragment <>text</>
      </>
    </Button>
    <Notice title={<>Hello</>} testID="notice">
      Some <Text weight={700}>strong</Text> words
    </Notice>
    <Card
      title="Card"
      note={<Badge>New</Badge>}
      footer={
        <Row>
          <Button onPress={() => log('first')}>First</Button>
          <Button onPress={() => log('second')}>Second</Button>
        </Row>
      }
      testID="card"
    />
    <Card title="Words" footer={<>Two days left</>} testID="words" />
  </>
);

const Spoken = () => (
  <>
    <Field label="Volume">
      <Slider defaultValue={30} testID="slider" />
    </Field>
    <Field label="Score">
      <Rating defaultValue={2} />
    </Field>
    <Field label="Fruit">
      <Select options={[{ value: 'a', label: 'Apple' }]} testID="select" />
    </Field>
    <Tabs label="Period" items={[{ id: 'day', label: 'Day', content: 'Today' }]} />
    <Menu label="Note" trigger={<Button>More</Button>}>
      <MenuItem>Open</MenuItem>
    </Menu>
    <Text weight={650} testID="middle">
      Middle
    </Text>
    <Text weight={950} testID="heavy">
      Heavy
    </Text>
  </>
);

const Sizes = () => (
  <>
    <Ring label="Goal" value={25} testID="ring" />
    <Field label="Guests">
      <Stepper defaultValue={2} />
    </Field>
  </>
);

mount({ pieces: Pieces, spoken: Spoken, sizes: Sizes });
