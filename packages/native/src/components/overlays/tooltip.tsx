import { cloneElement, useEffect, useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Animated, Text as Plain, View, useWindowDimensions } from 'react-native';
import type { HostInstance, StyleProp, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { isKeyboardFocus } from '../controls/pressable';
import type { PressableProps } from '../controls/pressable';
import { useLatest } from '../controls/value';
import { InRow } from '../layout/axis';
import { Paint, flat } from '../surface/paint';
import { Words, textOf } from '../text/words';
import { Scope, useCarry, useTheme } from '../theme/theme';
import { LEFT, byTouch, isRtl, listen, onWeb, takeEscape, through, webOnly } from '../web';
import { Placed } from './float';
import { dropShown, isWarm, showOnly, useLayer } from './layer';
import type { Anchor, FloatSide } from './spot';

type Taken =
  'onHoverIn' | 'onHoverOut' | 'onFocus' | 'onBlur' | 'onPressIn' | 'onPressOut' | 'onLongPress' | 'accessibilityHint';

export interface TooltipTriggerProps extends Pick<PressableProps, Taken | 'aria-label'> {
  ref?: Ref<HostInstance> | undefined;
}

export interface TooltipProps {
  text: ReactNode;
  children: ReactElement<TooltipTriggerProps>;
  label?: boolean | undefined;
  side?: FloatSide | undefined;
  tone?: Tone | undefined;
  delay?: number | undefined;
  style?: StyleProp<ViewStyle>;
  testID?: string | undefined;
}

const GRACE = 300;
const GAP = 8;

interface TipProps {
  text: ReactNode;
  side: FloatSide;
  host: { current: HostInstance | null };
  tone: Tone | undefined;
  style: StyleProp<ViewStyle>;
  testID: string | undefined;
  onEnter: () => void;
  onLeave: () => void;
  onAway: () => void;
}

interface Place {
  anchor: Anchor;
  x: number;
  y: number;
}

const same = (a: Place, b: Place) =>
  a.x === b.x && a.y === b.y && (['x', 'y', 'w', 'h', 'rtl'] as const).every((key) => a.anchor[key] === b.anchor[key]);

function Tip({ host, text, side, tone, style, testID, onEnter, onLeave, onAway }: TipProps) {
  const theme = useTheme(tone);
  const { skin, page, wall, type } = theme;
  const window = useWindowDimensions();
  const layer = useRef<HostInstance>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [shown] = useState(() => new Animated.Value(1));
  const away = useLatest(onAway);
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      const node = host.current;
      if (!node || !layer.current) {
        away.current();
        return;
      }
      layer.current.measureInWindow((x, y) => {
        node.measureInWindow((left, top, w, h) => {
          if (left + w < 0 || top + h < 0 || left > window.width || top > window.height) {
            away.current();
            return;
          }
          const next = { anchor: { x: left, y: top, w, h, rtl: isRtl(node) }, x, y };
          setPlace((now) => (now && same(now, next) ? now : next));
        });
      });
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [host, window.width, window.height, away]);

  const [ink, ground] = tone ? [skin.ink, skin.body] : [page.ground, flat(page.ink)];
  const font = type.size * 0.88;
  const radius = Math.min(14, skin.button.r ?? Math.max(4, wall.r - skin.pad));
  return (
    <View
      ref={layer}
      aria-hidden={onWeb ? undefined : true}
      importantForAccessibility="no-hide-descendants"
      style={[{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, zIndex: 1000 }, through]}
    >
      {place && (
        <View
          style={[
            { position: 'absolute', top: -place.y, width: window.width, height: window.height },
            { [LEFT]: -place.x },
            through,
          ]}
        >
          <Placed
            anchor={place.anchor}
            {...{ shown, side, testID }}
            align="center"
            gap={GAP}
            width={280}
            {...webOnly({ role: 'tooltip', onMouseEnter: onEnter, onMouseLeave: onLeave })}
            style={[{ paddingVertical: font * 0.55, paddingHorizontal: font * 0.85 }, style]}
          >
            <Paint
              body={ground}
              rim={tone ? skin.rim : flat(ink)}
              ring={tone ? 1 : 1.5}
              shadow={tone ? skin.shadow : null}
              radius={radius}
              ink={ink}
            />
            <Scope tone={tone} ink={ink} size={font}>
              <InRow value={false}>
                <Words>{text}</Words>
              </InRow>
            </Scope>
          </Placed>
        </View>
      )}
    </View>
  );
}

export function Tooltip({
  text,
  children,
  label = false,
  side = 'top',
  tone,
  delay = 500,
  style,
  testID,
}: TooltipProps): ReactElement {
  const id = useId();
  const layer = useLayer();
  const carry = useCarry();
  const host = useRef<HostInstance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(!onWeb);
  const focused = useRef(false);
  const pressing = useRef(false);
  const given = children.props;
  const words = textOf(text);

  const [self] = useState(() => ({
    hide: () => {
      clearTimeout(timer.current);
      setOpen(false);
      dropShown(self);
    },
  }));
  const wait = (run: () => void, time: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, time);
  };
  const show = () => {
    clearTimeout(timer.current);
    showOnly(self);
    setOpen(true);
  };
  const leave = () =>
    wait(() => {
      if (!focused.current) self.hide();
    }, GRACE);

  useEffect(() => self.hide, [self]);
  useEffect(() => {
    if (!open) return;
    return listen('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      takeEscape();
      self.hide();
    });
  }, [open, self]);
  useEffect(() => {
    if (!layer) return;
    layer(
      id,
      open
        ? carry(
            <Tip
              {...{ host, text, side, tone, style, testID }}
              onEnter={() => clearTimeout(timer.current)}
              onLeave={leave}
              onAway={self.hide}
            />,
          )
        : null,
    );
  });
  useEffect(() => () => layer?.(id, null), [layer, id]);

  const { ref } = given;
  const attach = (node: HostInstance | null) => {
    host.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const about = label
    ? { 'aria-label': words }
    : onWeb
      ? { 'aria-describedby': [(given as Record<string, unknown>)['aria-describedby'], id].filter(Boolean).join(' ') }
      : { accessibilityHint: [given.accessibilityHint, words].filter(Boolean).join('. ') };
  const longPress: TooltipTriggerProps['onLongPress'] = (event) => {
    given.onLongPress?.(event);
    if (touched) show();
  };
  return (
    <>
      {cloneElement(children, {
        ...about,
        ref: attach,
        onHoverIn: (event) => {
          given.onHoverIn?.(event);
          if (isWarm()) show();
          else wait(show, delay);
        },
        onHoverOut: (event) => {
          given.onHoverOut?.(event);
          leave();
        },
        onFocus: (event) => {
          given.onFocus?.(event);
          focused.current = isKeyboardFocus(event) && !pressing.current;
          if (focused.current) show();
        },
        onBlur: (event) => {
          given.onBlur?.(event);
          focused.current = false;
          self.hide();
        },
        onPressIn: (event) => {
          given.onPressIn?.(event);
          setTouched(byTouch(event));
          pressing.current = true;
          focused.current = false;
          self.hide();
        },
        onPressOut: (event) => {
          given.onPressOut?.(event);
          pressing.current = false;
        },
        ...(touched || given.onLongPress ? { onLongPress: longPress } : {}),
      } satisfies TooltipTriggerProps)}
      {onWeb && !label && (
        <Plain id={id} style={{ display: 'none' }}>
          {words}
        </Plain>
      )}
    </>
  );
}
