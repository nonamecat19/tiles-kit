import type { ReactElement, ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button } from '../controls/button';
import { Dialog, DialogClose } from '../overlays/dialog';
import type { Insets } from '../overlays/overlay';
import { Icon } from '../text/icon';
import { useTheme } from '../theme/theme';
import type { PickerLabels } from './words';

const NARROW = 600;
const WIDEST = 380;
const LEAST = 7 * 44;

const PATHS = {
  date: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1M4 11h16M8 3v5M16 3v5',
  time: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 8v4.5l3 2',
};

export const PickerIcon = ({ name }: { name: keyof typeof PATHS }): ReactElement => (
  <Icon>
    <Svg viewBox="0 0 24 24">
      <Path d={PATHS[name]} />
    </Svg>
  </Icon>
);

export interface PopupProps {
  open: boolean;
  title: string;
  words: PickerLabels;
  insets?: Insets | undefined;
  onClose: () => void;
  onDone?: (() => void) | undefined;
  children: ReactNode;
}

export function Popup({ open, title, words, insets, onClose, onDone, children }: PopupProps): ReactElement {
  const { width } = useWindowDimensions();
  const { tones } = useTheme();
  const isNarrow = width < NARROW;
  const pad = tones.c.pad;
  const room = Math.min(480, width - (isNarrow ? 16 : 32)) - 2 * pad;
  const grow = Math.max(0, Math.min(pad - 4, (LEAST - room) / 2));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      scale="s"
      side={isNarrow ? 'bottom' : undefined}
      insets={insets}
      style={isNarrow ? undefined : { width: WIDEST + 2 * pad }}
      actions={
        <>
          <DialogClose>{words.cancel}</DialogClose>
          {onDone && <Button onPress={onDone}>{words.done}</Button>}
        </>
      }
    >
      <View style={{ alignItems: 'center', marginHorizontal: -grow }}>{children}</View>
    </Dialog>
  );
}
