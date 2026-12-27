import { createContext, useContext, useEffect, useRef } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import type { Animated, GestureResponderEvent, HostInstance, ViewProps } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { Button, HEIGHTS } from '../controls/button';
import { Pressable } from '../controls/pressable';
import type { PressableProps } from '../controls/pressable';
import { Glyph } from '../controls/glyph';
import { Mark } from '../display/signs';
import { InRow } from '../layout/axis';
import { Paint, cornerStyle } from '../surface/paint';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { focusedNode, nodeOf, webOnly } from '../web';
import type { PageNode } from '../web';
import { Dialog } from './dialog';
import { Placed, useFloat } from './float';
import type { FloatApi, FloatTriggerProps } from './float';
import { Overlay } from './overlay';
import type { Insets } from './overlay';
import type { Anchor, FloatAlign, FloatSide } from './spot';

export type MenuTriggerProps = FloatTriggerProps;

export interface MenuProps extends ViewProps {
  label: string;
  trigger?: ReactElement<MenuTriggerProps> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  api?: Ref<FloatApi> | undefined;
  side?: FloatSide | undefined;
  align?: FloatAlign | undefined;
  look?: 'float' | 'sheet' | undefined;
  closeLabel?: string | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  insets?: Insets | undefined;
  children?: ReactNode;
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
const PAUSE = 500;
const ITEMS = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';

const itemsOf = (list: HostInstance | null): PageNode[] =>
  [...(nodeOf(list)?.querySelectorAll(ITEMS) ?? [])].filter((item) => item.getAttribute('aria-disabled') !== 'true');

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
    const items = itemsOf(list.current);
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

interface FloatProps extends MenuProps {
  anchor: Anchor;
  shown: Animated.Value;
}

function Float({ anchor, shown, side = 'bottom', align = 'start', tone = 'c', insets, style, children }: FloatProps) {
  const { skin, wall, type } = useTheme(tone);
  const radius = wall.r;
  return (
    <Scope tone={tone} ink={skin.ink} size={type.size} inner={innerRadius(radius, 6)}>
      <Placed {...{ anchor, shown, side, align, insets }} gap={4} width={320} style={[{ minWidth: 180 }, style]}>
        <Paint body={skin.body} rim={skin.rim} shadow={skin.shadow} {...{ radius }} ink={skin.ink} />
        <ScrollView
          style={[{ flexGrow: 0 }, cornerStyle(radius, wall.corner)]}
          contentContainerStyle={{ padding: 6 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </Placed>
    </Scope>
  );
}

interface MenuListProps {
  label: string;
  atEnd: { current: boolean };
  onClose: () => void;
  children: ReactNode;
}

function MenuList({ label, atEnd, onClose, children }: MenuListProps) {
  const list = useRef<HostInstance>(null);
  const onKeyDown = useKeys(list, onClose);
  useEffect(() => {
    if (atEnd.current) itemsOf(list.current).at(-1)?.focus();
    atEnd.current = false;
  }, [atEnd]);
  const onMouseMove = (event: { target: PageNode }) => {
    const item = event.target.closest(ITEMS);
    if (item && item !== focusedNode() && item.getAttribute('aria-disabled') !== 'true')
      item.focus({ preventScroll: true });
  };
  return (
    <View ref={list} role="menu" aria-label={label} {...webOnly({ onKeyDown, onMouseMove })}>
      {children}
    </View>
  );
}

export function Menu(props: MenuProps): ReactElement {
  const { label, trigger, open, onOpenChange, api, look, closeLabel = 'Close', tone, scale = 'm', insets } = props;
  const { side: _side, align: _align, api: _api, children, ...given } = props;
  const { trigger: _trigger, open: _open, onOpenChange: _change, look: _look, closeLabel: _close, ...kept } = given;
  const { label: _label, scale: _scale, insets: _insets, tone: _tone, ...rest } = kept;
  const window = useWindowDimensions();
  const waiting = useRef<(() => void) | null>(null);
  const atEnd = useRef(false);
  const isSheet = (hasPlace: boolean) => (look ? look === 'sheet' : window.width < NARROW || !hasPlace);
  const float = useFloat({
    trigger,
    open,
    onOpenChange,
    api,
    popup: 'menu',
    measured: (hasPlace) => !isSheet(hasPlace),
    onKeyDown(event) {
      if (event.defaultPrevented || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
      event.preventDefault();
      atEnd.current = event.key === 'ArrowUp';
      float.change(true);
    },
  });
  const { isOpen, anchor } = float;
  const close = () => float.change(false);
  const settle = () => {
    const run = waiting.current;
    waiting.current = null;
    run?.();
  };
  useEffect(() => settle, []);

  const state: MenuState = {
    scale,
    pick: (run) => {
      waiting.current = run;
      close();
    },
  };
  const rows = (
    <MenuList {...{ label, atEnd }} onClose={close}>
      <MenuContext value={state}>{children}</MenuContext>
    </MenuList>
  );
  return (
    <>
      {float.trigger}
      {isSheet(float.hasPlace) ? (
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
          {rows}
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
              <Float {...props} {...{ anchor, shown }}>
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
        onPress={(event: GestureResponderEvent) => {
          const stays = checked !== undefined && (event as unknown as { key?: string }).key === ' ';
          if (stays) onPress?.();
          else pick(() => onPress?.());
        }}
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
        <Words>{icon}</Words>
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
  label: ReactNode;
}

export function MenuGroup({ label, children, ...rest }: MenuGroupProps): ReactElement {
  const { inner, size } = useTheme();
  return (
    <View role="group" aria-label={textOf(label)} {...rest}>
      <Words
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
      </Words>
      {children}
    </View>
  );
}
