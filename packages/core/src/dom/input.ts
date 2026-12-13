import { pressKey, reorder, resize, select } from '../engine/model';
import type { Model } from '../engine/model';
import { dragTo, drop, mark, pickUp, tiltTo } from '../engine/motion';
import type { MotionState } from '../engine/motion';
import type { Plan } from '../engine/plan';
import type { Settings } from '../engine/settings';
import type { Ledger } from './ledger';
import type { PointerLight } from './light';
import { calm } from './loop';
import type { Roster } from './roster';
import { nameOf } from './tools';
import type { EditTools } from './tools';

export interface WallState {
  readonly motion: MotionState;
  model: Model;
  settings: Settings | null;
  plan: Plan | null;
}

export interface InputParts {
  state: WallState;
  roster: Roster;
  tools: EditTools;
  light: PointerLight;
  ledger: Ledger;
  signal: AbortSignal;
}

export interface InputActions {
  replan(): void;
  arrange(): void;
  dress(): void;
  paint(): void;
  run(): void;
  follow(tile: HTMLElement): void;
  collapse(): void;
}

export interface Input {
  release(): void;
}

export function attachInput(el: HTMLElement, parts: InputParts, act: InputActions): Input {
  const { state, roster, tools, light, ledger, signal } = parts;
  const { motion } = state;
  const doc = el.ownerDocument;
  let held = -1;

  const listen = <K extends keyof HTMLElementEventMap>(
    name: K,
    run: (e: HTMLElementEventMap[K]) => void,
    capture = false,
  ) => el.addEventListener(name, run, { signal, capture });

  const whileHeld = (name: 'pointermove' | 'pointerup' | 'pointercancel', run: (e: PointerEvent) => void) =>
    doc.addEventListener(
      name,
      (e) => {
        if (motion.drag && e.pointerId === held) run(e);
      },
      { signal },
    );

  const local = (e: PointerEvent): [number, number] => {
    const box = el.getBoundingClientRect();
    const scale = box.width / el.offsetWidth || 1;
    return [(e.clientX - box.left) / scale - el.clientLeft, (e.clientY - box.top) / scale - el.clientTop];
  };

  const name = (id: string) => nameOf(id, roster.tiles.get(id));
  const spanOf = (id: string) => state.plan?.targets.find((t) => t.id === id)?.span;
  const sayMoved = (id: string) => {
    const order = roster.wanted(state.model) ?? roster.order;
    tools.say((text) => text.moved(name(id), order.indexOf(id) + 1, order.length));
  };
  const sayResult = (id: string, resized: boolean) => {
    const span = resized ? spanOf(id) : undefined;
    if (span) tools.say((text) => text.resized(name(id), span[0], span[1]));
    else sayMoved(id);
  };

  const lean = (id: string | null, x: number, y: number) => {
    if (!state.settings?.tilt || calm()) return;
    tiltTo(motion, id, x, y, state.settings.tilt);
    if (motion.moving) act.run();
  };
  const settle = () => lean(null, 0, 0);

  const release = () => {
    if (!motion.drag || !state.settings) return;
    const { live, size, id } = motion.drag;
    drop(motion, state.settings);
    ledger.attr(el, 'data-drag', null);
    act.arrange();
    if (live) sayResult(id, size);
    act.run();
  };

  listen('pointerdown', (e) => {
    if (!state.model.editing || state.model.focused !== null || e.button > 0 || !state.settings) return;
    const target = e.target as Element;
    if (motion.drag || target.closest('[data-free]')) return;
    const onGrip = tools.grip !== null && target.closest('[data-grip]') === tools.grip;
    const id = onGrip ? state.model.selected : roster.owner(target)?.dataset['tile'];
    if (!id) return;
    const [x, y] = local(e);
    const picked = pickUp(motion, id, x, y, onGrip);
    if (!picked) return;
    e.preventDefault();
    held = e.pointerId;
    state.model = select(state.model, picked);
    ledger.attr(el, 'data-drag', onGrip ? 'size' : 'move');
    act.dress();
    roster.tiles.get(picked)?.focus({ preventScroll: true });
    act.paint();
  });

  listen('pointermove', (e) => {
    const leans = !motion.drag && !!state.settings?.tilt;
    const tile = roster.owner(e.target);
    const lights = light.needs(tile);
    if (!lights && !leans) return;
    const [x, y] = local(e);
    if (lights) light.move(x, y, tile);
    if (leans) lean(tile?.dataset['tile'] ?? null, x, y);
  });
  listen('pointerup', (e) => {
    if (e.pointerType === 'touch') settle();
  });
  listen('pointercancel', settle);
  listen('pointerleave', () => {
    if (!motion.drag) settle();
  });

  whileHeld('pointermove', (e) => {
    const drag = motion.drag;
    if (!drag || !state.plan) return;
    const [x, y] = local(e);
    const was = drag.live;
    const action = dragTo(motion, x, y, performance.now());
    if (!drag.live) return;
    if (!was) el.setPointerCapture(e.pointerId);
    if (action) {
      state.model =
        action.type === 'resize'
          ? resize(state.model, action.id, action.w, action.h, state.plan.cols)
          : reorder(state.model, roster.ids(), action.id, action.to);
      act.replan();
    }
    act.run();
  });
  whileHeld('pointerup', release);
  whileHeld('pointercancel', release);

  listen(
    'click',
    (e) => {
      if (!state.model.editing || (e.target as Element).closest('[data-free]')) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );

  listen('keydown', (e) => {
    const tile = e.target as HTMLElement;
    const { model, plan } = state;
    if (!model.editing || !plan || motion.drag || tile.parentElement !== el || !e.key.startsWith('Arrow')) return;
    const id = tile.dataset['tile'];
    if (!id || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const next = pressKey(model, plan, id, e.key, e.shiftKey);
    if (next === model) return;
    state.model = next;
    act.replan();
    act.arrange();
    act.follow(tile);
    sayResult(state.model.selected ?? id, next.sizes !== model.sizes);
    if (!motion.moving) act.run();
  });

  listen('focusin', (e) => {
    const target = e.target as HTMLElement;
    const tile = roster.owner(target);
    if (!tile) return;
    const id = tile.dataset['tile']!;
    const whole = target === tile || (target.parentElement === tile && target.hasAttribute('data-in'));
    if (whole && target.matches(':focus-visible')) {
      mark(motion, id);
      ledger.attr(tile, 'data-mark', '');
      act.paint();
    }
    if (state.model.editing && target === tile && !motion.drag && state.model.selected !== id) {
      state.model = select(state.model, id);
      act.dress();
      act.paint();
    }
  });
  listen('focusout', () => {
    if (motion.marked === null) return;
    const tile = roster.tiles.get(motion.marked);
    mark(motion, null);
    if (tile) ledger.attr(tile, 'data-mark', null);
    act.paint();
  });

  doc.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || state.model.focused === null) return;
      if (e.target === doc.body || el.contains(e.target as Node)) act.collapse();
    },
    { signal },
  );

  return { release };
}
