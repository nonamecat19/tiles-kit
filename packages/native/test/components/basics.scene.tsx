import { useState } from 'react';
import type { ReactNode } from 'react';
import { Image as Base, View } from 'react-native';
import { Button, Card, FitText, Grid, Image, Input, Row, Stack, Text } from '../../src/components/index';
import { Recipes } from './basics.example';
import { log, mount } from './mount';

const drawn = (width: number, height: number) =>
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="teal"/><circle cx="50%" cy="50%" r="20%" fill="gold"/></svg>`;
const BROKEN = 'data:image/png;base64,AAAA';

const Images = () => (
  <Grid min={100}>
    <Image src={drawn(120, 90)} alt="Borscht" ratio={4 / 3} testID="wide" />
    <Image src={drawn(200, 50)} alt="Soup" fit="contain" testID="contain" />
    <Image src={drawn(90, 90)} alt="" testID="decorative" />
    <Image src={BROKEN} alt="Pie" testID="broken" />
    <Image src={BROKEN} alt="Cake" failedLabel="Немає фото" fallback={<Text>C</Text>} testID="letter" />
    <Image src={null} alt="No photo yet" testID="empty" />
    <Image src={BROKEN} alt="" testID="quiet" />
    <Image src={drawn(90, 90)} alt="Round" radius={999} testID="round" />
    <Image
      src={drawn(90, 90)}
      alt="Own"
      testID="own"
      render={({ fit, source, ...rest }) => <Base {...rest} source={source} resizeMode={fit} testID="mine" />}
    />
  </Grid>
);

const Swap = () => {
  const [src, setSrc] = useState(BROKEN);
  return (
    <>
      <Image src={src} alt="Photo" testID="photo" style={{ width: 160 }} />
      <Button onPress={() => setSrc('https://photos.test/slow.png')}>Slow</Button>
      <Button onPress={() => setSrc(drawn(80, 80))}>Good</Button>
    </>
  );
};

const Boxes = ({ children }: { children: (width: number) => ReactNode }) => {
  const [width, setWidth] = useState(300);
  return (
    <>
      <Row>
        {[300, 150, 60].map((next) => (
          <Button key={next} scale="s" onPress={() => setWidth(next)}>
            {String(next)}
          </Button>
        ))}
      </Row>
      {children(width)}
    </>
  );
};

const LONG = 'Household budget 1 284.50';
const Fits = () => (
  <Boxes>
    {(width) => (
      <>
        <View style={{ width }} testID="box">
          <FitText testID="fit" style={{ fontSize: 24 }}>
            {LONG}
          </FitText>
        </View>
        <View style={{ width }}>
          <FitText testID="wrap" wrap minScale={0.7} style={{ fontSize: 24 }}>
            {LONG}
          </FitText>
        </View>
        <View style={{ maxWidth: width, alignItems: 'flex-start' }}>
          <FitText testID="loose" num minScale={0.1} style={{ fontSize: 24 }}>
            {LONG}
          </FitText>
        </View>
        <Row style={{ width }}>
          <FitText testID="row" minScale={0.1}>
            {LONG}
          </FitText>
          <Text style={{ flexShrink: 0 }}>End</Text>
        </Row>
        <View style={{ width }}>
          <FitText testID="end" align="end" role="heading">
            Short {7}
          </FitText>
        </View>
      </>
    )}
  </Boxes>
);

const names = ['Rent', 'Food', 'Utilities and internet', 'Transport', 'Health'];
const cells = (id: string) =>
  names.map((name) => (
    <Card key={name} testID={id} style={{ flexGrow: 1 }}>
      <Text>{name}</Text>
    </Card>
  ));

const Kept = () => {
  const [text, setText] = useState('');
  return <Input aria-label="Kept" value={text} onChangeText={setText} />;
};

const Grids = () => (
  <Boxes>
    {(width) => (
      <>
        <View style={{ width: width === 300 ? 333 : width }}>
          <Grid min={90} gap={10} testID="auto" onLayout={() => log('layout')}>
            {cells('auto-cell')}
          </Grid>
        </View>
        <View style={{ width }}>
          <Grid columns={3} gap="s">
            {cells('three')}
          </Grid>
        </View>
        <Grid columns={2} min={40}>
          {cells('two')}
          <Kept key="kept" />
        </Grid>
        <Stack align="start">
          <Grid columns={7} gap={1} testID="hug">
            {names.map((name) => (
              <Text key={name}>{name[0]}</Text>
            ))}
          </Grid>
        </Stack>
      </>
    )}
  </Boxes>
);

mount({ images: Images, swap: Swap, fits: Fits, grids: Grids, example: () => <Recipes photo={null} /> });
