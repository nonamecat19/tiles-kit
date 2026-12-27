import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { Pressable } from '../controls/pressable';
import type { PressableProps } from '../controls/pressable';
import { Paint, flat } from '../surface/paint';
import { Heading, Text } from '../text/text';
import type { HeadingLevel } from '../text/text';
import type { Scale } from '../text/type';
import { Words, isInline } from '../text/words';
import { fade } from '../theme/color';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { webOnly } from '../web';
import { InRow } from './axis';
import { HAIRLINE } from './divider';
import { spaceOf } from './stack';
import type { Space } from './stack';

interface CardBase
  extends
    Omit<ViewProps, 'ref'>,
    Pick<PressableProps, 'ref' | 'onPress' | 'onLongPress' | 'disabled' | 'busy' | 'pressed' | 'current'> {
  title?: ReactNode;
  note?: ReactNode;
  footer?: ReactNode;
  level?: HeadingLevel | undefined;
  look?: 'line' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  pad?: Space | undefined;
  gap?: Space | undefined;
}

export type CardProps = CardBase &
  ({ actions?: ReactNode; onPress?: undefined; onLongPress?: undefined } | { actions?: undefined });

const PADS: Readonly<Record<Scale, number>> = { s: 0.7, m: 1, l: 1.4 };

const Note = ({ children }: { children: ReactNode }) =>
  isInline(children) ? (
    <Text scale="s" muted>
      {children}
    </Text>
  ) : (
    <Words scale="s" muted>
      {children}
    </Words>
  );

export function Card(props: CardProps): ReactElement {
  const { title, note, footer, actions, level = 3, look, tone, scale = 'm', pad, gap, style, children, ...own } = props;
  const { onPress, onLongPress, disabled, busy, pressed, current, ...rest } = own;
  const { skin, ink, wall, inner, nested } = useTheme(tone);
  const active = Boolean(onPress ?? onLongPress);
  const radius = nested ? inner : wall.r;
  const space = pad === undefined ? skin.pad * PADS[scale] : spaceOf(pad);
  const between = gap === undefined ? space * 0.65 : spaceOf(gap);
  const body = look ? null : tone ? skin.body : skin.tint;
  const edge = look
    ? { rim: flat(ink), ring: Math.max(1.5, wall.ring) }
    : tone
      ? { rim: skin.rim }
      : { rim: flat(fade(ink, HAIRLINE)), ring: 1 };
  const chosen = (pressed ?? current) ? { rim: flat(ink), ring: 3 } : edge;
  const inside = (down: boolean) => (
    <>
      <Paint
        body={body}
        shadow={tone && !look ? (down ? skin.press.shadow : skin.shadow) : null}
        radius={radius}
        ink={ink}
        {...chosen}
      />
      <Scope tone={tone} inner={innerRadius(radius, space)}>
        <InRow value={false}>
          {(title != null || note != null || actions != null) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 2 }}>
                {title != null &&
                  (active ? <Text weight={700}>{title}</Text> : <Heading level={level}>{title}</Heading>)}
                {note != null && <Note>{note}</Note>}
              </View>
              <InRow value={true}>
                <Words>{actions}</Words>
              </InRow>
            </View>
          )}
          <Words>{children}</Words>
          {footer != null && (
            <View style={{ marginTop: 'auto', gap: 4 }}>
              <Note>{footer}</Note>
            </View>
          )}
        </InRow>
      </Scope>
    </>
  );
  const box: StyleProp<ViewStyle> = [{ padding: space, gap: between, minWidth: 0 }, style];
  if (!active)
    return (
      <View {...rest} {...webOnly({ 'aria-current': current || undefined })} style={box}>
        {inside(false)}
      </View>
    );
  return (
    <Pressable {...rest} {...{ onPress, onLongPress, disabled, busy, pressed, current, radius, ink }} style={box}>
      {(state) => inside(state.pressed)}
    </Pressable>
  );
}
