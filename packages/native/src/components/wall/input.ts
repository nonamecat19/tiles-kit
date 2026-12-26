import { PanResponder } from 'react-native';
import type { GestureResponderEvent, GestureResponderHandlers } from 'react-native';
import { applyDrag, nudge, select } from '../../arrangement/index';
import { syncOrder } from '../../arrangement/model';
import type { Sizes } from '../../layout/types';
import { dragTo, drop, pickUp, tiltTo } from '../../motion/index';
import { onWeb } from '../web';
import { cornerOf, elementOf } from './host';
import { STEPS } from './labels';
import type { StepName } from './labels';
import { orderOf } from './members';
import type { Core } from './stage';

const HOLD_MS = 300;
const SLOP = 8;

interface Press {
  id: string;
  grip: boolean;
  pointer: number;
  pageX: number;
  pageY: number;
  x: number;
  y: number;
  placed: boolean;
}

interface Gesture {
  id: string;
  span: readonly [number, number] | undefined;
  order: readonly string[];
  sizes: Sizes;
}

export interface KeyPress {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  preventDefault(): void;
}

export interface TouchHandlers extends GestureResponderHandlers {
  onTouchEnd: () => void;
  onTouchCancel: () => void;
}

export interface Input {
  handlers(id: string | null): TouchHandlers;
  readonly held: boolean;
  key(id: string, event: KeyPress): void;
  act(id: string, name: StepName): void;
  lean(id: string | null, x: number, y: number): void;
  release(): void;
  forget(): void;
  cancel(): void;
}

const ARROWS: Readonly<Record<string, readonly [dx: number, dy: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function createInput(core: Core): Input {
  const { motion, members } = core;
  let press: Press | null = null;
  let gesture: Gesture | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isLocked = false;

  const lock = (on: boolean) => {
    if (on === isLocked) return;
    isLocked = on;
    core.lock(on);
  };

  const spanOf = (id: string) => core.plan?.targets.find((t) => t.id === id)?.span;
  const nameOf = (id: string) => members.tiles.get(id)?.name() ?? id;
  const sayResult = (id: string, resized: boolean) => {
    const span = resized ? spanOf(id) : undefined;
    const order = orderOf(core.model, members);
    core.say((text) =>
      span ? text.resized(nameOf(id), span[0], span[1]) : text.moved(nameOf(id), order.indexOf(id) + 1, order.length),
    );
  };

  const begin = (id: string): Gesture => ({
    id,
    span: spanOf(id),
    order: syncOrder(core.model, core.order()),
    sizes: core.model.sizes,
  });

  const commit = ({ id, span, order, sizes }: Gesture) => {
    const now = spanOf(id);
    if (core.model.sizes !== sizes && span && now?.[0] === span[0] && now[1] === span[1]) {
      core.model = { ...core.model, sizes };
      core.replan();
    }
    core.arrange();
    const next = syncOrder(core.model, core.order()).filter((one) => order.includes(one));
    const known = order.filter((one) => next.includes(one));
    if (core.model.sizes !== sizes || known.some((one, i) => one !== next[i])) core.saved();
  };

  const forget = () => {
    if (motion.drag) return;
    gesture = null;
    lock(false);
  };

  const letGo = () => {
    clearTimeout(timer);
    press = null;
  };

  const release = () => {
    letGo();
    if (!motion.drag || !core.settings) return;
    const { live, size, id } = motion.drag;
    drop(motion, core.settings);
    const ended = gesture;
    forget();
    if (ended) commit(ended);
    if (core.calm) core.still();
    if (live) sayResult(id, size);
    core.paint();
    core.run();
  };

  const take = (from: Press) => {
    const picked = pickUp(motion, from.id, from.x, from.y, from.grip);
    if (!picked) return;
    gesture = begin(picked);
    core.model = select(core.model, picked);
    lock(true);
    core.show();
    core.paint();
    elementOf(members.tiles.get(picked)?.host())?.focus({ preventScroll: true });
  };

  const inWall = (id: string, x: number, y: number) => {
    const at = motion.tiles.find((tile) => tile.id === id)?.frame;
    return [(at?.x ?? 0) + x, (at?.y ?? 0) + y] as const;
  };

  const pressOf = ({ nativeEvent }: GestureResponderEvent, id: string, grip: boolean): Press => {
    const { pageX, pageY, locationX, locationY, identifier } = nativeEvent;
    const [x, y] = inWall(id, locationX, locationY);
    return { id, grip, pointer: identifier, pageX, pageY, x, y, placed: true };
  };

  const leanFrom = (from: Press) => {
    if (onWeb) {
      lean(from.id, from.x, from.y);
      return;
    }
    from.placed = false;
    cornerOf(members.tiles.get(from.id)?.host(), (left, top) => {
      if (press !== from) return;
      [from.x, from.y] = inWall(from.id, from.pageX - left, from.pageY - top);
      from.placed = true;
      lean(from.id, from.x, from.y);
    });
  };

  const placeOf = (from: Press, { nativeEvent }: GestureResponderEvent) =>
    [from.x + nativeEvent.pageX - from.pageX, from.y + nativeEvent.pageY - from.pageY] as const;

  const lean = (id: string | null, x: number, y: number) => {
    const tilt = core.settings?.tilt;
    if (!tilt || core.calm || motion.drag) return;
    tiltTo(motion, id, x, y, tilt);
    if (motion.moving) core.run();
  };

  const start = (event: GestureResponderEvent, tile: string | null): boolean => {
    const id = tile ?? core.model.selected;
    if (id === null || !core.settings || motion.drag) return false;
    const now = pressOf(event, id, tile === null);
    if (!core.model.editing || core.model.opened !== null) {
      press = now;
      leanFrom(now);
      return false;
    }
    letGo();
    press = now;
    const isMouse = (event.nativeEvent as { type?: string }).type === 'mousedown';
    if (isMouse) event.preventDefault();
    if (isMouse || now.grip) {
      take(now);
      return true;
    }
    timer = setTimeout(() => take(now), HOLD_MS);
    return false;
  };

  const wants = (event: GestureResponderEvent): boolean => {
    if (!press || event.nativeEvent.identifier !== press.pointer) return false;
    if (motion.drag) return true;
    const { pageX, pageY } = event.nativeEvent;
    const [x, y] = placeOf(press, event);
    if (press.placed) lean(press.id, x, y);
    if (Math.hypot(pageX - press.pageX, pageY - press.pageY) > SLOP) letGo();
    return false;
  };

  const move = (event: GestureResponderEvent) => {
    if (!press || !motion.drag || !core.plan || event.nativeEvent.identifier !== press.pointer) return;
    const [x, y] = placeOf(press, event);
    const action = dragTo(motion, x, y, Date.now());
    if (!motion.drag.live) return;
    if (action) {
      core.model = applyDrag(core.model, core.plan, action);
      core.replan();
    }
    core.run();
  };

  const end = () => {
    const tapped = press;
    lean(null, 0, 0);
    if (tapped && !motion.drag && core.model.editing && core.model.opened === null) {
      core.model = select(core.model, motion.tiles.find(({ id }) => id === tapped.id)?.host ?? tapped.id);
      core.show();
    }
    release();
  };

  const stop = () => {
    lean(null, 0, 0);
    release();
  };

  const stepBy = (id: string, dx: number, dy: number, grow: boolean) => {
    const { model, plan } = core;
    if (!plan || motion.drag) return;
    const next = nudge(model, plan, id, dx, dy, grow);
    if (next === model) return;
    const lead = next.selected ?? id;
    const from = begin(lead);
    core.model = next;
    core.replan();
    commit(from);
    core.show();
    core.follow(id);
    sayResult(lead, next.sizes !== model.sizes);
    core.run();
  };

  return {
    get held() {
      return motion.drag !== null;
    },
    handlers: (id) => ({
      ...PanResponder.create({
        onStartShouldSetPanResponderCapture: (event) => start(event, id),
        onMoveShouldSetPanResponderCapture: wants,
        onPanResponderMove: move,
        onPanResponderRelease: end,
        onPanResponderTerminate: stop,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
      }).panHandlers,
      onTouchEnd: end,
      onTouchCancel: stop,
    }),
    key(id, event) {
      const arrow = ARROWS[event.key];
      if (!arrow || !core.model.editing || motion.drag || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      stepBy(id, arrow[0], arrow[1], event.shiftKey);
    },
    act(id, name) {
      const [dx, dy, grow] = STEPS[name];
      stepBy(id, dx, dy, grow);
    },
    lean,
    release,
    forget,
    cancel() {
      letGo();
      motion.drag = null;
      gesture = null;
      lock(false);
    },
  };
}
