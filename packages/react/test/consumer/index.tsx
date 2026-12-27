import '@tiles-kit/react/css';
import { Button, Dialog, Theme, Tile, Wall } from '@tiles-kit/react';
import type { WallApi } from '@tiles-kit/react';
import { masonry } from '@tiles-kit/themes';

export const save = (stage: WallApi<'a'>): 'a'[] => stage.save().order;
export const page = (
  <Theme theme={masonry} page>
    <Wall gap={1} order={['a']}>
      {(id) => <Tile id={id} size={{ w: 2, h: 1 }} />}
    </Wall>
    <Button look="hot">Save</Button>
  </Theme>
);

// @ts-expect-error
export const gap = <Wall gpa={1} />;
// @ts-expect-error
export const id = <Tile id={5} />;
// @ts-expect-error
export const look = <Button look="cold">Save</Button>;
// @ts-expect-error
export const open = <Dialog open="yes" onClose={() => {}} />;
// @ts-expect-error
export const theme = <Theme theme="masonry" />;
