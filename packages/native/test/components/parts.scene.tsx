import { Button, Card, Divider, Donut, Kbd, Progress, Row, Text } from '../../src/components/index';
import { mount } from './mount';

const TONES = ['a', 'b', 'c', 'd'] as const;
const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän saves the whole family budget for the next month';

const Labels = () => (
  <>
    <Divider label="or" testID="divider" />
    <Divider label={LONG} testID="long" />
    <Progress label={<Text>Left</Text>} value={40} />
    <Row>
      <Kbd testID="ctrl">Ctrl</Kbd>
      <Kbd testID="k">K</Kbd>
      <Button>
        Save <Kbd>S</Kbd>
      </Button>
    </Row>
    <Donut
      data={[
        { label: 'One', value: 1 },
        { label: 'Two', value: 2 },
      ]}
      caption="Shares"
      scale="s"
    />
  </>
);

mount({
  labels: Labels,
  themed: () => (
    <>
      <Labels />
    </>
  ),
  cards: () => (
    <>
      {TONES.map((tone) => (
        <Card key={tone} tone={tone}>
          <Divider label="or" />
          <Kbd>Ctrl</Kbd>
        </Card>
      ))}
    </>
  ),
});
