import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import type {
  AccessibilityActionEvent,
  FocusEvent,
  GestureResponderEvent,
  HostInstance,
  StyleProp,
  ViewProps,
  ViewStyle,
} from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import type { Frame } from '../../motion/index';
import type { TileSpec } from '../../plan/types';
import { isKeyboardFocus } from '../controls/pressable';
import { useLatest } from '../controls/value';
import { cornerStyle } from '../surface/paint';
import { Words } from '../text/words';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { LEFT, onWeb, webOnly } from '../web';
import { useEase } from './ease';
import { place } from './host';
import type { KeyPress } from './input';
import { STEP_NAMES } from './labels';
import type { StepName } from './labels';
import type { Material } from './material';
import type { Member } from './members';
import { Shade, Shape, createOutlines } from './shape';
import type { Stage } from './stage';

export interface TileProps extends Omit<ViewProps, 'id' | 'children' | 'onLayout'>, Omit<TileSpec, 'id'> {
  id: string;
  tone?: Tone | undefined;
  material?: Material | undefined;
  label?: string | undefined;
  onPress?: ((event: GestureResponderEvent) => void) | undefined;
  children?: ReactNode;
}

export const StageContext = createContext<{ stage: Stage; hint: string } | null>(null);
export const EntryContext = createContext('');

const FADE = 300;
const UNDER = -1;
const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'];
const touches = StyleSheet.create({ none: { pointerEvents: 'none' }, whole: { pointerEvents: 'box-only' } });
const GRAB = webOnly({ cursor: 'grab', userSelect: 'none', WebkitTouchCallout: 'none' });

type Whole = { target: unknown; currentTarget: unknown };
const isOwn = ({ target, currentTarget }: Whole) => target === currentTarget;

export function Tile({
  id,
  size,
  sizePlain,
  tone,
  cut,
  slot,
  area,
  material,
  label,
  onPress,
  'aria-label': name,
  style,
  children,
  ...rest
}: TileProps): ReactElement {
  const context = useContext(StageContext);
  if (!context) throw new Error('tiles-kit: put <Tile> into <Wall>');
  const { stage, hint } = context;
  const entry = useContext(EntryContext);
  const kind = slot === undefined ? 'tile' : 'guest';
  const { skin, wall, page, reducedMotion, forcedColors } = useTheme(tone, kind);
  const isShaded = !forcedColors && (page.shadow.length > 0 || Boolean(page.moving.shadow?.length));
  const host = useRef<HostInstance>(null);
  const shade = useRef<HostInstance>(null);
  const drawn = useRef<Frame | null>(null);
  const [outlines] = useState(createOutlines);
  const [down, setDown] = useState(false);
  const spec: TileSpec = { id, size, sizePlain, cut, slot, area };
  const latest = useLatest({ spec, name: label || name || id });
  const member = useMemo<Member>(
    () => ({
      id,
      entry,
      host: () => host.current,
      spec: () => latest.current.spec,
      name: () => latest.current.name,
      paint(frame, all) {
        const last = all ? null : drawn.current;
        place(host.current, frame, last);
        if (shade.current) place(shade.current, { ...frame, z: UNDER }, last && { ...last, z: UNDER });
        outlines.draw(frame.path, frame.ring, last);
        drawn.current = frame;
      },
    }),
    [id, entry, latest, outlines],
  );
  const view = useSyncExternalStore(
    stage.subscribe,
    () => stage.tile(id),
    () => null,
  );
  useLayoutEffect(() => stage.add(member), [stage, member]);
  useLayoutEffect(() => stage.touch(), [stage, JSON.stringify(spec)]);
  const repaint = useCallback(() => stage.repaint(member), [stage, member]);
  useLayoutEffect(repaint);

  const isShown = view !== null && !view.away;
  const opacity = useEase(view?.away ? 0 : 1, reducedMotion ? 0 : FADE);
  const isDown = down && !view?.editing;
  const pressTime = reducedMotion ? 0 : skin.press.seconds * 1000;
  const sink = useEase(isDown ? skin.press.tile : 0, pressTime);
  const dip = useEase(isDown ? skin.press.content : 0, pressTime);
  const editing = view?.editing ?? false;
  const handlers = useMemo(() => stage.input.handlers(id), [stage, id]);
  const labels = stage.labels();
  useEffect(() => {
    if (editing) setDown(false);
  }, [editing]);

  const focus = {
    onFocus: (event: FocusEvent) => {
      if (isOwn(event)) stage.focus(id, isKeyboardFocus(event));
    },
    onBlur: () => stage.blur(),
  };
  const named = latestName(label, name, id);
  const spoken = !editing
    ? { 'aria-label': onPress ? undefined : name }
    : onWeb
      ? webOnly({
          tabIndex: 0,
          role: rest.role ?? 'group',
          'aria-label': named,
          'aria-roledescription': labels.tile,
          'aria-describedby': hint,
          onKeyDown: (event: KeyPress & Whole) => {
            if (isOwn(event)) stage.input.key(id, event);
          },
          onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
        })
      : {
          accessible: true,
          accessibilityLabel: `${named}, ${labels.tile}`,
          accessibilityHint: labels.hint,
          accessibilityState: { selected: view?.selected ?? false },
          accessibilityActions: STEP_NAMES.map((step) => ({ name: step, label: labels[step] })),
          onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) =>
            stage.input.act(id, nativeEvent.actionName as StepName),
        };
  const leans = webOnly({
    onMouseMove: ({ nativeEvent }: { nativeEvent: { clientX: number; clientY: number } }) =>
      stage.hover(id, nativeEvent.clientX, nativeEvent.clientY),
    onMouseLeave: () => stage.input.lean(null, 0, 0),
  });
  const radii = Object.fromEntries(
    CORNERS.map((corner, i) => [corner, cornerStyle(view?.r[i] ?? 0, wall.corner).borderRadius]),
  );
  const inside: StyleProp<ViewStyle> = [StyleSheet.absoluteFill, { padding: skin.pad }, style];
  const content = (
    <Scope {...{ tone, kind }} inner={innerRadius(wall.r, skin.pad)}>
      <Words>{children}</Words>
    </Scope>
  );
  const at = { position: 'absolute', top: 0, [LEFT]: 0 } as const;
  const look = { skin, material, alt: view?.alt ?? false, outlines, repaint, marks: stage.marks };
  const sunk = [StyleSheet.absoluteFill, { opacity, transform: [{ translateY: sink }] }];
  const tile = (
    <View
      {...rest}
      {...spoken}
      {...focus}
      {...leans}
      {...handlers}
      {...(isShown ? {} : { 'aria-hidden': true, ...webOnly({ inert: true }) })}
      ref={host}
      style={[
        at,
        !isShown ? touches.none : editing && touches.whole,
        view === null && { opacity: 0 },
        editing && GRAB,
        webOnly({ outlineStyle: 'none' }),
      ]}
    >
      <Animated.View style={sunk}>
        <Shape
          {...look}
          id={id}
          w={view?.w ?? 1}
          h={view?.h ?? 1}
          pressed={isDown}
          selected={view?.selected ?? false}
          marked={view?.marked ?? false}
        />
        <View ref={outlines.clip} style={[StyleSheet.absoluteFill, radii, { overflow: 'hidden' }]}>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: dip }] }]}>
            {onPress ? (
              <Pressable
                role="button"
                aria-label={name}
                {...focus}
                {...webOnly({ tabIndex: editing ? -1 : 0 })}
                onPress={onPress}
                onPressIn={() => setDown(true)}
                onPressOut={() => setDown(false)}
                style={[inside, webOnly({ outlineStyle: 'none' })]}
              >
                {content}
              </Pressable>
            ) : (
              <View style={inside}>{content}</View>
            )}
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
  if (!isShaded) return tile;
  return (
    <>
      <View ref={shade} aria-hidden style={[at, touches.none, view === null && { opacity: 0 }]}>
        <Animated.View style={sunk}>
          <Shade {...look} />
        </Animated.View>
      </View>
      {tile}
    </>
  );
}

const latestName = (label: string | undefined, name: string | undefined, id: string) => label || name || id;
