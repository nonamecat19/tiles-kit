import { createContext, useContext, useId, useRef } from 'react';
import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react';
import { Animated, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ViewProps, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { Button } from '../controls/button';
import type { ButtonProps } from '../controls/button';
import { Glyph } from '../controls/glyph';
import { Mark } from '../display/signs';
import { InRow } from '../layout/axis';
import { ScrollerContext } from '../layout/scroller';
import type { ScrollLock } from '../layout/scroller';
import { Paint, cornerStyle } from '../surface/paint';
import { Heading } from '../text/text';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { through, webOnly } from '../web';
import { useFlight } from './flying';
import type { Flight } from './flying';
import { Overlay } from './overlay';
import type { Insets } from './overlay';
import { useSwipe } from './swipe';
import type { Swipe } from './swipe';

export interface DialogProps extends ViewProps {
  open: boolean;
  onClose: (value: string) => void;
  onClosed?: (() => void) | undefined;
  title?: ReactNode;
  actions?: ReactNode;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  side?: 'start' | 'end' | 'bottom' | undefined;
  closeLabel?: string | undefined;
  dismiss?: boolean | undefined;
  locked?: boolean | undefined;
  scroll?: boolean | undefined;
  swipe?: boolean | undefined;
  insets?: Insets | undefined;
  children?: ReactNode;
}

export const CloseContext = createContext<((value?: string) => void) | null>(null);
const WIDTHS = {
  center: { s: 360, m: 480, l: 720 },
  bottom: { s: 480, m: 640, l: 960 },
  side: { s: 320, m: 420, l: 640 },
} as const;
const PLACES = {
  center: { justifyContent: 'center', alignItems: 'center' },
  bottom: { justifyContent: 'flex-end', alignItems: 'center' },
  start: { alignItems: 'flex-start' },
  end: { alignItems: 'flex-end' },
} as const satisfies Record<string, ViewStyle>;

interface BodyProps extends Omit<DialogProps, 'swipe'> {
  titleId: string;
  swipe: Swipe;
  flight: Flight;
}

function Body({
  onClose,
  title,
  actions,
  tone = 'c',
  scale = 'm',
  side,
  closeLabel,
  scroll = true,
  insets = {},
  titleId,
  flight,
  swipe,
  onLayout,
  style,
  children,
  open: _open,
  onClosed: _onClosed,
  dismiss: _dismiss,
  locked: _locked,
  ...rest
}: BodyProps) {
  const { skin, wall, type } = useTheme(tone);
  const window = useWindowDimensions();
  const place = side ?? 'center';
  const edge = side ? 8 : 16;
  const tall = side === 'start' || side === 'end';
  const pads = {
    paddingTop: edge + (insets.top ?? 0),
    paddingBottom: edge + (insets.bottom ?? 0),
    paddingStart: edge + (insets.start ?? 0),
    paddingEnd: edge + (insets.end ?? 0),
  };
  const widths = tall ? WIDTHS.side : side ? WIDTHS.bottom : WIDTHS.center;
  const width = Math.min(widths[scale], window.width - pads.paddingStart - pads.paddingEnd);
  const { parts } = flight;
  const scroller = useRef<ScrollLock>(null);
  const heading = title != null && (
    <Heading
      {...webOnly({ id: titleId })}
      style={{ fontSize: type.size * 1.5, lineHeight: type.size * 1.75, flexShrink: 1 }}
    >
      {title}
    </Heading>
  );
  const box = { gap: 18, padding: skin.pad };
  const inside = (
    <>
      {closeLabel === undefined ? (
        heading
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0, alignSelf: 'center' }}>{heading}</View>
          <Button look="plain" scale="s" icon aria-label={closeLabel} onPress={() => onClose('')}>
            <Glyph name="clear" />
          </Button>
        </View>
      )}
      <Words>{children}</Words>
      {actions != null && (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: 10,
            marginTop: side ? 'auto' : 4,
          }}
        >
          <InRow value={true}>
            <Words>{actions}</Words>
          </InRow>
        </View>
      )}
    </>
  );
  return (
    <CloseContext value={(value = '') => onClose(value)}>
      <Scope tone={tone} ink={skin.ink} size={type.size} inner={innerRadius(wall.r, skin.pad)}>
        <View style={[{ flex: 1 }, through, pads, PLACES[place]]}>
          <Animated.View
            {...rest}
            {...swipe.handlers}
            ref={flight.hold}
            onLayout={(event) => {
              swipe.measure(event.nativeEvent.layout);
              flight.laid();
              onLayout?.(event);
            }}
            style={[
              { width, flexShrink: 1, maxHeight: '100%' },
              tall && { flexGrow: 1 },
              style,
              {
                transform: [
                  { translateX: parts.x },
                  { translateY: parts.y },
                  tall ? { translateX: swipe.drag } : { translateY: swipe.drag },
                ],
              },
            ]}
          >
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { opacity: parts.skin, transform: [{ scaleX: parts.wide }, { scaleY: parts.high }] },
                { pointerEvents: 'none' },
              ]}
            >
              <Paint body={skin.body} rim={skin.rim} shadow={skin.shadow} radius={wall.r} ink={skin.ink} />
            </Animated.View>
            <Animated.View
              style={[
                { flexShrink: 1, minHeight: 0, opacity: parts.see, transform: [{ scale: parts.fit }] },
                tall && { flexGrow: 1 },
              ]}
            >
              {scroll ? (
                <ScrollView
                  ref={scroller as Ref<ComponentRef<typeof ScrollView>>}
                  keyboardShouldPersistTaps="handled"
                  {...(side === 'bottom' && { bounces: false, overScrollMode: 'never', scrollEventThrottle: 16 })}
                  onScroll={swipe.onScroll}
                  style={[{ flexGrow: tall ? 1 : 0, flexShrink: 1 }, cornerStyle(wall.r, wall.corner)]}
                  contentContainerStyle={[box, tall && { flexGrow: 1 }]}
                >
                  <ScrollerContext value={scroller}>{inside}</ScrollerContext>
                </ScrollView>
              ) : (
                <View style={[box, { flexShrink: 1, minHeight: 0 }, tall && { flexGrow: 1 }]}>{inside}</View>
              )}
            </Animated.View>
          </Animated.View>
        </View>
      </Scope>
    </CloseContext>
  );
}

export function Dialog({ role, swipe: canSwipe = true, ...props }: DialogProps): ReactElement {
  const { open, onClose, onClosed, title, side, dismiss = true, locked = false, 'aria-label': label } = props;
  const id = `${useId()}-title`;
  const isAlert = role === 'alertdialog';
  const leave = () => {
    if (!locked) onClose('');
  };
  const swipe = useSwipe({ open, side, can: canSwipe && dismiss && !locked, leave });
  const flight = useFlight(open, swipe.take);
  return (
    <Overlay
      open={open}
      flight={flight}
      role={isAlert ? 'alertdialog' : undefined}
      onRequestClose={leave}
      onVeilPress={dismiss ? leave : undefined}
      onClosed={onClosed}
      label={label}
      labelledBy={title != null ? id : undefined}
      describedBy={(props as { 'aria-describedby'?: string })['aria-describedby']}
    >
      {() => <Body {...props} {...(isAlert ? {} : { role })} titleId={id} flight={flight} swipe={swipe} />}
    </Overlay>
  );
}

export interface SheetProps extends DialogProps {}

export function Sheet({ side = 'bottom', closeLabel = 'Close', ...rest }: SheetProps): ReactElement {
  return <Dialog {...rest} side={side} closeLabel={closeLabel} />;
}

export interface DialogCloseProps extends ButtonProps {
  value?: string | undefined;
}

export function DialogClose({ value, onPress, look = 'line', ...rest }: DialogCloseProps): ReactElement {
  const close = useContext(CloseContext);
  return (
    <Button
      {...rest}
      look={look}
      onPress={(event) => {
        onPress?.(event);
        close?.(value);
      }}
    />
  );
}

export interface ConfirmProps extends Omit<
  DialogProps,
  'onClose' | 'actions' | 'dismiss' | 'locked' | 'side' | 'closeLabel' | 'title' | 'scroll' | 'swipe'
> {
  title: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  danger?: boolean | undefined;
  busy?: boolean | undefined;
}

export function Confirm({
  onConfirm,
  onCancel,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  scale = 's',
  children,
  ...rest
}: ConfirmProps): ReactElement {
  const id = useId();
  return (
    <Dialog
      {...webOnly({ 'aria-describedby': children != null ? id : undefined })}
      {...rest}
      role="alertdialog"
      scale={scale}
      dismiss={false}
      locked={busy}
      onClose={onCancel}
      actions={
        <>
          <DialogClose disabled={busy}>{cancelLabel}</DialogClose>
          <Button kind={danger ? 'error' : undefined} busy={busy} onPress={onConfirm}>
            {danger && <Mark kind="warning" status={null} size={18} />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children != null && (
        <View {...webOnly({ id })}>
          <Words muted>{children}</Words>
        </View>
      )}
    </Dialog>
  );
}
