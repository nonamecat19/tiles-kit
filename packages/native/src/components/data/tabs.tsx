import { useEffect, useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import type { HostInstance, ViewProps } from 'react-native';
import { HEIGHTS, controlRadius } from '../controls/button';
import { Pressable } from '../controls/pressable';
import { InRow } from '../layout/axis';
import { Paint, flat } from '../surface/paint';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { Scope, useTheme } from '../theme/theme';
import { isRtl, onWeb, webOnly } from '../web';

export interface TabItem<Id extends string = string> {
  id: Id;
  label: ReactNode;
  content?: ReactNode;
  disabled?: boolean | undefined;
}

export interface TabsProps<Id extends string = string> extends Omit<ViewProps, 'children'> {
  items: readonly TabItem<Id>[];
  label: string;
  selected?: NoInfer<Id> | undefined;
  defaultSelected?: NoInfer<Id> | undefined;
  onSelectedChange?: ((id: Id) => void) | undefined;
  manual?: boolean | undefined;
  look?: 'line' | undefined;
  scale?: Scale | undefined;
}

const PAD = 4;

interface KeyEvent {
  key: string;
  currentTarget: unknown;
  preventDefault: () => void;
}

export function Tabs<Id extends string = string>({
  items,
  label,
  selected,
  defaultSelected,
  onSelectedChange,
  manual = false,
  look,
  scale = 'm',
  style,
  ...rest
}: TabsProps<Id>): ReactElement {
  const uid = useId();
  const { ink, skin, inner, size, forcedColors } = useTheme();
  const [own, setOwn] = useState<Id | undefined>(defaultSelected);
  const open = items.filter((item) => !item.disabled);
  const wanted = selected ?? own;
  const now = items.find((item) => item.id === wanted)?.id ?? open[0]?.id;
  const [seen, setSeen] = useState<readonly Id[]>([]);
  if (now !== undefined && !seen.includes(now)) setSeen([...seen, now]);
  const tabs = useRef(new Map<Id, HostInstance>());
  const places = useRef(new Map<Id, number>());
  const strip = useRef<{ scrollTo(to: { x: number; animated: boolean }): void } | null>(null);
  const { reducedMotion } = useTheme();
  const height = HEIGHTS[scale];
  const font = size * SCALES[scale];
  const line = look === 'line';
  const radius = line ? 0 : controlRadius(skin, inner);
  const tabRadius = Math.max(0, radius - PAD);

  useEffect(() => {
    const x = now === undefined ? undefined : places.current.get(now);
    if (!onWeb && x !== undefined) strip.current?.scrollTo({ x: Math.max(0, x - height), animated: !reducedMotion });
  }, [now, height, reducedMotion]);

  const choose = (id: Id) => {
    if (id === now) return;
    setOwn(id);
    onSelectedChange?.(id);
  };
  const move = (from: Id, event: KeyEvent) => {
    const step = isRtl(event.currentTarget) ? -1 : 1;
    const at = open.findIndex((item) => item.id === from);
    const targets: Record<string, number> = {
      ArrowRight: at + step,
      ArrowLeft: at - step,
      Home: 0,
      End: open.length - 1,
    };
    const to = targets[event.key];
    if (to === undefined || !open.length) return;
    event.preventDefault();
    const { id } = open[(to + open.length) % open.length]!;
    tabs.current.get(id)?.focus();
    if (!manual) choose(id);
  };

  return (
    <View {...rest} style={[{ minWidth: 0, gap: 16 }, style]}>
      <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
        {line ? (
          <View style={{ position: 'absolute', bottom: 0, start: 0, end: 0, borderBottomWidth: 1, borderColor: ink }} />
        ) : (
          <Paint body={skin.tint} radius={radius} />
        )}
        <ScrollView
          ref={strip as never}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: line ? 0 : PAD }}
        >
          <View role="tablist" aria-label={label} style={{ flexDirection: 'row' }}>
            {items.map((item) => {
              const on = item.id === now;
              const color = on && !line ? skin.button.on : ink;
              return (
                <Pressable
                  key={item.id}
                  ref={(node: HostInstance | null) => {
                    if (node) tabs.current.set(item.id, node);
                    else tabs.current.delete(item.id);
                  }}
                  role="tab"
                  aria-selected={on}
                  disabled={item.disabled}
                  ink={color}
                  sink={0}
                  radius={tabRadius}
                  onPress={() => choose(item.id)}
                  onLayout={(event) => places.current.set(item.id, event.nativeEvent.layout.x)}
                  {...webOnly({
                    id: `${uid}-${item.id}-tab`,
                    'aria-controls': item.content === undefined ? undefined : `${uid}-${item.id}`,
                    tabIndex: on ? 0 : -1,
                    onKeyDown: (event: KeyEvent) => move(item.id, event),
                  })}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: font * 0.5,
                    minWidth: height,
                    minHeight: height,
                    paddingVertical: font * 0.4,
                    paddingHorizontal: height * 0.36,
                  }}
                >
                  {on && !line && (
                    <View style={{ position: 'absolute', top: PAD, bottom: PAD, start: 0, end: 0 }}>
                      <Paint body={flat(ink)} radius={tabRadius} />
                    </View>
                  )}
                  {on && (line || forcedColors) && (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        start: 0,
                        end: 0,
                        borderBottomWidth: 4,
                        borderColor: ink,
                        borderStyle: 'solid',
                      }}
                    />
                  )}
                  <Scope ink={color} size={font}>
                    <InRow value={true}>
                      <Words style={{ lineHeight: font * 1.2 }}>{item.label}</Words>
                    </InRow>
                  </Scope>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>
      {items.map((item) =>
        item.content === undefined || (item.id !== now && !seen.includes(item.id)) ? null : (
          <View
            key={item.id}
            role="tabpanel"
            {...webOnly({ id: `${uid}-${item.id}`, 'aria-labelledby': `${uid}-${item.id}-tab` })}
            style={[{ minWidth: 0 }, item.id !== now && { display: 'none' }]}
          >
            <Words>{item.content}</Words>
          </View>
        ),
      )}
    </View>
  );
}
