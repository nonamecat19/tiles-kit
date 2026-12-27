import { useEffect, useId, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, View } from 'react-native';
import type { ViewProps } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { HEIGHTS, controlRadius } from '../controls/button';
import { Glyph } from '../controls/glyph';
import { Pressable } from '../controls/pressable';
import { InRow } from '../layout/axis';
import { HAIRLINE } from '../layout/divider';
import { Paint, flat } from '../surface/paint';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';

export interface DisclosureProps extends ViewProps {
  title: ReactNode;
  icon?: ReactNode;
  note?: ReactNode;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  look?: 'cards' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  disabled?: boolean | undefined;
  children?: ReactNode;
}

function Arrow({ open, size }: { open: boolean; size: number }) {
  const { reducedMotion } = useTheme();
  const [turn] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    const toValue = open ? 1 : 0;
    const move = Animated.timing(turn, { toValue, duration: reducedMotion ? 0 : 200, useNativeDriver: !onWeb });
    move.start();
    return () => move.stop();
  }, [open, reducedMotion, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Glyph name="down" size={size} />
    </Animated.View>
  );
}

export function Disclosure({
  title,
  icon,
  note,
  open,
  defaultOpen = false,
  onOpenChange,
  look,
  tone,
  scale = 'm',
  disabled,
  style,
  children,
  ...rest
}: DisclosureProps): ReactElement {
  const id = useId();
  const [own, setOwn] = useState(defaultOpen);
  const isOpen = open ?? own;
  const [seen, setSeen] = useState(isOpen);
  if (isOpen && !seen) setSeen(true);
  const { ink: around, inner, size, wall } = useTheme();
  const { skin } = useTheme(tone);
  const ink = tone ? skin.ink : around;
  const boxed = Boolean(tone ?? look);
  const radius = tone ? Math.min(28, wall.r) : look ? controlRadius(skin, inner) : inner;
  const x = boxed ? Math.max(16, Math.min(radius, 28) * 0.6) : 0;
  const font = size * SCALES[scale];
  return (
    <View {...rest} style={[{ minWidth: 0 }, style]}>
      {tone ? (
        <Paint body={skin.body} rim={skin.rim} shadow={skin.shadow} {...{ radius, ink }} />
      ) : (
        look && <Paint body={skin.tint} rim={flat(fade(ink, HAIRLINE))} ring={1} {...{ radius, ink }} />
      )}
      <Scope tone={tone} ink={ink} size={font} inner={boxed ? innerRadius(radius, x) : undefined}>
        <Pressable
          aria-expanded={isOpen}
          {...webOnly({ 'aria-controls': seen ? id : undefined })}
          disabled={disabled}
          onPress={() => {
            setOwn(!isOpen);
            onOpenChange?.(!isOpen);
          }}
          radius={radius}
          ink={ink}
          sink={0}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            minHeight: HEIGHTS[scale],
            paddingVertical: font * 0.45,
            paddingHorizontal: x,
          }}
        >
          <Words>{icon}</Words>
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
            <InRow value={false}>
              <Words weight={700}>{title}</Words>
            </InRow>
          </View>
          {note != null && (
            <InRow value={true}>
              <Words muted align="end" style={{ fontSize: font * 0.86, lineHeight: font * 1.16 }}>
                {note}
              </Words>
            </InRow>
          )}
          <Arrow open={isOpen} size={font * 1.2} />
        </Pressable>
        {seen && (
          <View
            {...webOnly({ id })}
            style={[{ paddingTop: 4, paddingBottom: 16, paddingHorizontal: x }, !isOpen && { display: 'none' }]}
          >
            <InRow value={false}>
              <Words>{children}</Words>
            </InRow>
          </View>
        )}
      </Scope>
    </View>
  );
}
