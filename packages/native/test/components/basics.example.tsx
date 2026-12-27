import { useState } from 'react';
import { Card, ColorField, ColorPicker, Field, FitText, Grid, Image, Text } from '@tiles-kit/native/components';

const colors = [
  { value: '#FFD54A', label: 'Yellow' },
  { value: '#1E90FF', label: 'Blue' },
];

export function Recipes({ photo }: { photo: string | null }) {
  const [light, setLight] = useState('#1E90FF');
  return (
    <>
      <Grid min={140} gap="m">
        <Card style={{ flexGrow: 1 }}>
          <Image src={photo} alt="Borscht in a clay bowl" ratio={4 / 3} fallback={<Text>B</Text>} />
          <FitText minScale={0.7} wrap style={{ fontSize: 22 }}>
            Borscht with garlic buns
          </FitText>
        </Card>
        <Card style={{ flexGrow: 1 }}>
          <FitText num style={{ fontSize: 40 }}>
            1 284.50
          </FitText>
        </Card>
      </Grid>
      <Field label="Kitchen light">
        <ColorPicker value={light} onValueChange={setLight} swatches={colors} clearable />
      </Field>
      <Field label="Label">
        <ColorField swatches={colors} onValueChange={(color) => console.log(color)} />
      </Field>
    </>
  );
}
