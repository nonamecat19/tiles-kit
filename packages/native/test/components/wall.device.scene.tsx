import { useState } from 'react';
import { AccessibilityInfo, BackHandler, View } from 'react-native';
import { Path } from 'react-native-svg';
import { Dialog, Screen, Text, Tile, Wall } from '../../src/components/index';
import type { WallApi } from '../../src/components/index';
import { log, mount } from './mount';
import { BOARD, WIDTH } from './wall.specs';

type Style = Record<string, unknown> & { transform?: Record<string, number | string>[] };

const css = (value: unknown) => (typeof value === 'number' ? `${value}px` : String(value));
const page = globalThis as unknown as { back?: () => boolean; stage?: WallApi | null; act?: unknown };

Object.assign(HTMLElement.prototype, {
  setNativeProps(this: HTMLElement, { style: { transform = [], zIndex, ...rest } }: { style: Style }) {
    this.style.transform = transform
      .flatMap((one) => Object.entries(one).map(([name, v]) => `${name}(${name === 'scale' ? v : css(v)})`))
      .join(' ');
    if (zIndex !== undefined) this.style.zIndex = String(zIndex);
    for (const [name, value] of Object.entries(rest)) this.style.setProperty(name, css(value));
  },
});
Object.assign(Path.prototype, {
  setNativeProps(this: { elementRef: { current: Element } }, { d }: { d: string }) {
    this.elementRef.current.setAttribute('d', d);
  },
});
Object.assign(AccessibilityInfo, { announceForAccessibility: (text: string) => log(text) });
Object.assign(BackHandler, {
  addEventListener: (_: string, run: () => boolean) => {
    page.back = run;
    return { remove: () => delete page.back };
  },
});

interface Fiber {
  memoizedProps: { onAccessibilityAction?: (event: object) => void; accessibilityActions?: { name: string }[] };
  return: Fiber | null;
  alternate: Fiber | null;
}

page.act = (id: string, name: string) => {
  const node = document.querySelector(`[data-testid="tile-${id}"]`)! as unknown as Record<string, Fiber>;
  let fiber: Fiber | null = node[Object.keys(node).find((key) => key.startsWith('__reactFiber$'))!]!;
  const speaks = (one: Fiber | null) => (one?.memoizedProps.onAccessibilityAction ? one : null);
  while (fiber && !speaks(fiber) && !speaks(fiber.alternate)) fiber = fiber.return;
  fiber = speaks(fiber) ?? speaks(fiber?.alternate ?? null);
  if (!fiber) throw new Error(`"${id}" takes no actions`);
  const { onAccessibilityAction, accessibilityActions } = fiber.memoizedProps;
  if (!accessibilityActions!.some((one) => one.name === name)) throw new Error(`no action "${name}"`);
  onAccessibilityAction!({ nativeEvent: { actionName: name } });
};

function Board() {
  const [order, setOrder] = useState(BOARD.map(({ id }) => id));
  return (
    <View style={{ width: WIDTH }}>
      <Wall
        order={order}
        onOrderChange={setOrder}
        editing
        api={(stage) => {
          page.stage = stage;
        }}
      >
        {(id) => (
          <Tile {...BOARD.find((spec) => spec.id === id)!} tone="a" testID={`tile-${id}`}>
            {id}
          </Tile>
        )}
      </Wall>
    </View>
  );
}

const Scrolled = () => (
  <Screen testID="screen">
    <Board />
    <View style={{ height: 1200 }} />
  </Screen>
);
const Opened = () => (
  <Dialog open onClose={() => {}} title="Board">
    <Board />
  </Dialog>
);

const Leaning = ({ filled = false }: { filled?: boolean }) => (
  <View style={{ width: WIDTH }}>
    <Wall tilt={6} cols={2}>
      <Tile id="lean" size={{ w: 2, h: 2 }} tone="a" testID="tile-lean">
        {filled && (
          <View testID="content" style={{ position: 'absolute', right: 20, top: 20, width: 60, height: 60 }}>
            <Text>Text</Text>
          </View>
        )}
      </Tile>
    </Wall>
  </View>
);

mount({ bare: () => <Leaning />, filled: () => <Leaning filled />, board: Board, scrolled: Scrolled, opened: Opened });
