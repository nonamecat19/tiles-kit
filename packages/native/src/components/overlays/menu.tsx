import { cloneElement, createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Animated, I18nManager, ScrollView, View, useWindowDimensions } from 'react-native';
import type { GestureResponderEvent, HostInstance, ViewProps } from 'react-native';
import type { Tone } from '@tile-kit/themes';
import { Button, HEIGHTS } from '../controls/button';
import { Pressable } from '../controls/pressable';
import type { PressableProps } from '../controls/pressable';
import { Glyph } from '../controls/glyph';
import { Mark } from '../display/signs';
import { InRow } from '../layout/axis';
import { Paint, cornerStyle } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { focusedNode, isRtl, nodeOf, webOnly } from '../web';
import type { PageNode } from '../web';
import { Dialog } from './dialog';
import { Overlay } from './overlay';
import type { Insets } from './overlay';

export interface MenuTriggerProps {
  onPress?: PressableProps['onPress'];
  ref?: Ref<HostInstance> | undefined;
}

export interface MenuProps extends ViewProps {
  label: string;
  trigger?: ReactElement<MenuTriggerProps> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  side?: 'top' | 'bottom' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  look?: 'float' | 'sheet' | undefined;
  closeLabel?: string | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  insets?: Insets | undefined;
  children?: ReactNode;
}

interface Anchor {
  x: number;
  y: number;
  w: number;
  h: number;
  rtl: boolean;
}

interface MenuKeyEvent {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  defaultPrevented: boolean;
  preventDefault: () => void;
}

const NARROW = 600;
const EDGE = 8;
const PAUSE = 500;
const ITEMS = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';
const SWAPS = I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL;

interface MenuState {
  scale: Scale;
  pick: (run: () => void) => void;
}
const MenuContext = createContext<MenuState>({ scale: 'm', pick: (run) => run() });

function useKeys(list: { current: HostInstance | null }, close: () => void) {
  const typed = useRef({ text: '', at: 0 });
  return (event: MenuKeyEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Tab') {
      event.preventDefault();
      close();
      return;
    }
    const all = [...(nodeOf(list.current)?.querySelectorAll(ITEMS) ?? [])];
    const items = all.filter((item) => item.getAttribute('aria-disabled') !== 'true');
    if (!items.length) return;
    const at = items.indexOf(focusedNode() as PageNode);
    const steps: Record<string, number> = {
      Home: 0,
      End: items.length - 1,
      ArrowDown: at + 1,
      ArrowUp: Math.max(at, 0) - 1,
    };
    const to = steps[event.key];
    if (to !== undefined) {
      event.preventDefault();
      items[(to + items.length) % items.length]!.focus();
      return;
    }
    if (event.key.length !== 1 || event.key === ' ') return;
    const now = Date.now();
    const text = (now - typed.current.at > PAUSE ? '' : typed.current.text) + event.key.toLowerCase();
    typed.current = { text, at: now };
    const same = [...text].every((letter) => letter === text[0]);
    const wanted = same ? text[0]! : text;
    const from = same ? at + 1 : Math.max(0, at);
    [...items.slice(from), ...items.slice(0, from)]
      .find((item) => item.textContent?.trim().toLowerCase().startsWith(wanted))
      ?.focus();
  };
}

interface FloatProps extends Omit<MenuProps, 'onKeyDown'> {
  anchor: Anchor;
  shown: Animated.Value;
  onKeyDown: (event: MenuKeyEvent) => void;
  list: Ref<HostInstance>;
}

function Float({
  label,
  anchor,
  shown,
  side = 'bottom',
  align = 'start',
  tone = 'c',
  insets = {},
  onKeyDown,
  list,
  style,
  children,
}: FloatProps) {
  const { skin, wall, type } = useTheme(tone);
  const window = useWindowDimensions();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const { x, y, w, h, rtl } = anchor;
  const top = EDGE + (insets.top ?? 0);
  const bottom = window.height - EDGE - (insets.bottom ?? 0);
  const [above, below] = [y - EDGE / 2 - top, bottom - (y + h + EDGE / 2)];
  const high = size?.h ?? 0;
  const up = side === 'top' ? above >= high || above > below : below < high && above > below;
  const wide = size?.w ?? 0;
  const atStart = align === 'start' ? !rtl : rtl;
  const wantedX = align === 'center' ? x + (w - wide) / 2 : atStart ? x : x + w - wide;
  const left = Math.max(EDGE, Math.min(wantedX, window.width - EDGE - wide));
  const radius = wall.r;
  return (
    <Scope tone={tone} ink={skin.ink} size={type.size} inner={innerRadius(radius, 6)}>
      <Animated.View
        onLayout={({ nativeEvent: { layout } }) => {
          const next = { w: layout.width, h: layout.height };
          setSize((now) => (now?.w === next.w && now.h === next.h ? now : next));
        }}
        style={[
          {
            position: 'absolute',
            [SWAPS ? 'right' : 'left']: left,
            minWidth: 180,
            maxWidth: Math.min(320, window.width - 2 * EDGE),
            maxHeight: Math.max(120, up ? above : below),
          },
          up ? { bottom: window.height - y + EDGE / 2 } : { top: y + h + EDGE / 2 },
          style,
          { opacity: size ? shown : 0 },
        ]}
      >
        <Paint body={skin.body} rim={skin.rim} shadow={skin.shadow} {...{ radius }} ink={skin.ink} />
        <ScrollView
          style={[{ flexGrow: 0 }, cornerStyle(radius, wall.corner)]}
          contentContainerStyle={{ padding: 6 }}
          keyboardShouldPersistTaps="handled"
        >
          <View ref={list} role="menu" aria-label={label} {...webOnly({ onKeyDown })}>
            {children}
          </View>
        </ScrollView>
      </Animated.View>
    </Scope>
  );
}

export function Menu(props: MenuProps): ReactElement {
  const { label, trigger, open, onOpenChange, look, closeLabel = 'Close', tone, scale = 'm', insets } = props;
  const { side: _side, align: _align, children, ...given } = props;
  const { trigger: _trigger, open: _open, onOpenChange: _change, look: _look, closeLabel: _close, ...kept } = given;
  const { label: _label, scale: _scale, insets: _insets, tone: _tone, ...rest } = kept;
  const window = useWindowDimensions();
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const host = useRef<HostInstance | null>(null);
  const list = useRef<HostInstance>(null);
  const waiting = useRef<(() => void) | null>(null);
  const sheet = look ? look === 'sheet' : window.width < NARROW || !trigger;

  const change = (next: boolean) => {
    setOwn(next);
    if (next !== isOpen) onOpenChange?.(next);
  };
  const close = () => change(false);
  const settle = () => {
    const run = waiting.current;
    waiting.current = null;
    run?.();
  };
  useEffect(() => settle, []);
  useEffect(() => {
    if (!isOpen || sheet) return;
    host.current?.measureInWindow((x, y, w, h) => setAnchor({ x, y, w, h, rtl: isRtl(host.current) }));
  }, [isOpen, sheet, window.width, window.height]);

  const onKeyDown = useKeys(list, close);
  const state: MenuState = {
    scale,
    pick: (run) => {
      waiting.current = run;
      close();
    },
  };
  const rows = <MenuContext value={state}>{children}</MenuContext>;
  const pressed = (event: GestureResponderEvent) => {
    trigger?.props.onPress?.(event);
    change(!isOpen);
  };
  const attach = (node: HostInstance | null) => {
    host.current = node;
    const ref = trigger?.props.ref;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <>
      {trigger &&
        cloneElement(trigger, {
          ref: attach,
          onPress: pressed,
          'aria-expanded': isOpen,
          ...webOnly({ 'aria-haspopup': 'menu' }),
        } as MenuTriggerProps)}
      {sheet ? (
        <Dialog
          {...rest}
          open={isOpen}
          onClose={close}
          onClosed={settle}
          title={label}
          side="bottom"
          tone={tone}
          insets={insets}
          actions={
            <Button look="line" onPress={close} style={{ flexGrow: 1 }}>
              {closeLabel}
            </Button>
          }
        >
          <View ref={list} role="menu" aria-label={label} {...webOnly({ onKeyDown })}>
            {rows}
          </View>
        </Dialog>
      ) : (
        <Overlay
          open={isOpen && anchor !== null}
          veil={false}
          label={label}
          onRequestClose={close}
          onVeilPress={close}
          onClosed={settle}
        >
          {(shown) =>
            anchor && (
              <Float {...props} {...{ anchor, shown, onKeyDown, list }}>
                {rows}
              </Float>
            )
          }
        </Overlay>
      )}
    </>
  );
}

export interface MenuItemParts {
  children: ReactNode;
  icon?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  danger?: boolean | undefined;
  disabled?: boolean | undefined;
}

export interface MenuItemProps
  extends MenuItemParts, Omit<PressableProps, keyof MenuItemParts | 'onPress' | 'role' | 'busy' | 'pressed'> {
  onPress?: (() => void) | undefined;
}

type Kind = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';

interface ItemProps extends MenuItemProps {
  kind: Kind;
  checked?: boolean;
}

function Item({
  kind,
  checked,
  icon,
  note,
  end,
  danger = false,
  onPress,
  children,
  style,
  ...rest
}: ItemProps): ReactElement {
  const { scale, pick } = useContext(MenuContext);
  const theme = useTheme();
  const { inner } = theme;
  const font = theme.size * SCALES[scale];
  const small = { fontSize: font * 0.86, lineHeight: font * 1.12 };
  return (
    <Scope size={font}>
      <Pressable
        {...rest}
        {...(checked === undefined ? {} : { 'aria-checked': checked })}
        role={kind as 'menuitem'}
        radius={inner}
        sink={0}
        onPress={() => pick(() => onPress?.())}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: font * 0.7,
            minHeight: HEIGHTS[scale],
            paddingVertical: font * 0.4,
            paddingHorizontal: Math.max(12, inner * 0.6),
          },
          style,
        ]}
      >
        {icon}
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
          <InRow value={false}>
            <Words weight={danger ? 700 : undefined}>{children}</Words>
            {note != null && (
              <Words muted style={small}>
                {note}
              </Words>
            )}
          </InRow>
        </View>
        {end != null && (
          <Words muted style={[small, { fontVariant: ['tabular-nums'] }]}>
            {end}
          </Words>
        )}
        {checked !== undefined && (
          <View style={{ opacity: checked ? 1 : 0 }}>
            <Glyph name="check" />
          </View>
        )}
        {danger && <Mark kind="fault" size={font * 1.15} />}
      </Pressable>
    </Scope>
  );
}

export const MenuItem = (props: MenuItemProps): ReactElement => <Item {...props} kind="menuitem" />;

export interface MenuCheckProps extends MenuItemProps {
  checked: boolean;
  onValueChange?: ((checked: boolean) => void) | undefined;
}

export function MenuCheck({ checked, onValueChange, onPress, ...rest }: MenuCheckProps): ReactElement {
  const press = () => {
    onPress?.();
    onValueChange?.(!checked);
  };
  return <Item {...rest} kind="menuitemcheckbox" checked={checked} onPress={press} />;
}

export interface MenuRadioProps extends MenuItemProps {
  checked: boolean;
}

export const MenuRadio = (props: MenuRadioProps): ReactElement => <Item {...props} kind="menuitemradio" />;

export interface MenuGroupProps extends ViewProps {
  label: string;
}

export function MenuGroup({ label, children, ...rest }: MenuGroupProps): ReactElement {
  const { inner, size } = useTheme();
  return (
    <View role="group" aria-label={label} {...rest}>
      <Text
        aria-hidden
        muted
        weight={700}
        style={{
          fontSize: size * 0.86,
          lineHeight: size * 1.15,
          paddingTop: size * 0.5,
          paddingBottom: size * 0.2,
          paddingHorizontal: Math.max(12, inner * 0.6),
        }}
      >
        {label}
      </Text>
      {children}
    </View>
  );
}
