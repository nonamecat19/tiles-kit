import type { ReactElement, ReactNode, Ref } from 'react';
import { ScrollView } from 'react-native';
import type { ViewProps } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { HAIRLINE } from '../layout/divider';
import { Paint, cornerStyle, flat } from '../surface/paint';
import { Heading } from '../text/text';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { fade } from '../theme/color';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { CloseContext } from './dialog';
import { Placed, useFloat } from './float';
import type { FloatApi, FloatTriggerProps } from './float';
import { Overlay } from './overlay';
import type { Insets } from './overlay';
import type { Anchor, FloatAlign, FloatSide } from './spot';

export interface PopoverProps extends Omit<ViewProps, 'children'> {
  title?: ReactNode;
  trigger?: ReactElement<FloatTriggerProps> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  api?: Ref<FloatApi> | undefined;
  side?: FloatSide | undefined;
  align?: FloatAlign | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  insets?: Insets | undefined;
  children?: ReactNode;
}

const WIDTHS: Readonly<Record<Scale, number>> = { s: 260, m: 360, l: 520 };
const LIFT = [{ dx: 0, dy: 10, blur: 28, spread: -8, inset: false, color: '#00000059' }];

export function Popover({
  title,
  trigger,
  open,
  onOpenChange,
  api,
  side = 'bottom',
  align = 'center',
  tone = 'c',
  scale = 'm',
  insets,
  style,
  children,
  'aria-label': label,
  ...rest
}: PopoverProps): ReactElement {
  const { skin, wall, type } = useTheme(tone);
  const float = useFloat({ trigger, open, onOpenChange, api, popup: 'dialog', measured: () => true });
  const close = () => float.change(false);
  const radius = Math.min(28, wall.r);
  const body = (anchor: Anchor, shown: Parameters<Parameters<typeof Overlay>[0]['children']>[0]) => (
    <CloseContext value={close}>
      <Scope tone={tone} ink={skin.ink} size={type.size} inner={innerRadius(radius, skin.pad)}>
        <Placed {...rest} {...{ anchor, shown, side, align, insets, style }} gap={8} width={WIDTHS[scale]}>
          <Paint
            body={skin.body}
            rim={flat(fade(skin.ink, HAIRLINE))}
            ring={1}
            shadow={skin.shadow}
            boxes={LIFT}
            radius={radius}
            ink={skin.ink}
          />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={[{ flexGrow: 0, flexShrink: 1 }, cornerStyle(radius, wall.corner)]}
            contentContainerStyle={{ padding: skin.pad, gap: 14 }}
          >
            {title != null && (
              <Heading style={{ fontSize: type.size * 1.15, lineHeight: type.size * 1.4 }}>{title}</Heading>
            )}
            <Words>{children}</Words>
          </ScrollView>
        </Placed>
      </Scope>
    </CloseContext>
  );
  return (
    <>
      {float.trigger}
      <Overlay
        open={float.isOpen && float.anchor !== null}
        veil={false}
        label={label ?? (textOf(title) || undefined)}
        onRequestClose={close}
        onVeilPress={close}
      >
        {(shown) => float.anchor && body(float.anchor, shown)}
      </Overlay>
    </>
  );
}
