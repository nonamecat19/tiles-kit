import { describe, expect, test } from 'vitest';
import {
  BREAKS,
  CORNERS,
  DEFAULTS,
  adopt,
  applyDrag,
  columnsFor,
  createModel,
  createMotion,
  dragTo,
  drop,
  frames,
  hitTile,
  load,
  openTile,
  pickUp,
  plan,
  pressKey,
  reorder,
  resize,
  resolveSettings,
  retarget,
  save,
  setEditing,
  step,
  tiltTo,
} from '../src/engine';
import { movingTiles } from '../src/motion/travel';
import { createPlanner } from '../src/plan/plan';
import type { AreaGrid, Model, MotionState, Plan, Settings, Sizes, TileSpec } from '../src/engine';
import { DEMO, planOf } from './engine.helpers';
import saved from './saved/engine.json';

const WIDTHS: [number, number][] = [
  [324, 4],
  [600, 6],
  [800, 8],
  [1152, 12],
];
const IDS = DEMO.map((s) => s.id);

function start(plan: Plan, settings: Settings): MotionState {
  const state = createMotion();
  retarget(state, plan, settings, { jump: true });
  frames(state, settings);
  return state;
}

function run(state: MotionState, settings: Settings, hz = 60, limit = 2000): number {
  let n = 0;
  while (step(state, 1 / hz, settings) && n < limit) n++;
  return n;
}

const boxes = (state: MotionState) => state.tiles.map((t) => t.e.map((s) => s.x));

describe('settings', () => {
  test('columns follow the wall width', () => {
    expect([0, 559, 560, 740, 1000, 1500].map((w) => columnsFor(w))).toEqual([4, 4, 6, 8, 12, 16]);
    expect(columnsFor(700, { 0: 2, 600: 5 })).toBe(5);
    expect(BREAKS[0]).toBe(4);
  });

  test('an undefined setting is the default', () => {
    expect(resolveSettings({ gap: undefined, r: 3 })).toEqual({ ...DEFAULTS, r: 3 });
  });
});

describe('plan matches the saved walls', () => {
  for (const nest of ['cut', 'inset', 'plain'] as const) {
    for (const [width, cols] of WIDTHS) {
      test(`${nest} at ${cols} columns`, () => {
        const now = planOf(width, { nest });
        const old = saved.plans[`${nest} ${width}` as keyof typeof saved.plans];
        const tiles: Record<string, { box: number[]; r: number[]; cut: number[][]; mouth: number }> = old.tiles;
        expect(now.cols).toBe(cols);
        expect([now.cols, now.rows, now.cw, now.R, now.J]).toEqual(old.grid);
        expect(now.targets.map((t) => t.id)).toEqual(IDS);
        for (const t of now.targets) {
          const T = tiles[t.id]!;
          t.box.forEach((v, i) => expect(v, `${t.id} edge ${i}`).toBeCloseTo(T.box[i]!, 6));
          CORNERS.forEach((k, i) => {
            expect(t.r[i], `${t.id} ${k}`).toBeCloseTo(T.r[i]!, 6);
            T.cut[i]!.forEach((v, n) => expect(t.cut[i]![n]).toBeCloseTo(v, 6));
          });
          expect(t.mouth).toBe(T.mouth);
        }
      });
    }
  }

  test.each(['dense', 'flow', 'columns', 'rows', 'rail'] as const)('layout %s', (layout) => {
    const now = planOf(1152, { layout, rows: 4, joint: 'gap' });
    const old: Record<string, number[]> = saved.layouts[layout];
    for (const t of now.targets) {
      t.box.forEach((v, i) => expect(v).toBeCloseTo(old[t.id]![i]!, 6));
    }
  });

  test('a moving wall follows the saved frames', () => {
    const settings = resolveSettings({ stiff: 170, damp: 0.76, stretch: 0.9 });
    const state = start(planOf(1152, settings), settings);
    retarget(state, planOf(600, settings), settings);
    for (let i = 0; i < 60; i++) {
      step(state, 1 / 60, settings);
      state.tiles.forEach((t, k) =>
        t.e.forEach((s, n) => expect(Math.abs(s.x - saved.motion[i]![k * 4 + n]!)).toBeLessThan(0.1)),
      );
    }
  });
});

describe('plan', () => {
  test('areas', () => {
    const p = planOf(
      400,
      { layout: 'areas' },
      {},
      [
        { id: 'a', area: 'a' },
        { id: 'b', area: 'b' },
      ],
      {
        areas: {
          4: [
            ['a', 'a', 'a', 'a'],
            ['a', 'a', 'a', 'b'],
          ],
        },
      },
    );
    expect(p.targets.map((t) => t.span)).toEqual([
      [4, 2],
      [1, 1],
    ]);
    expect(p.targets[0]!.cut[2]![3]).toBe(12);
  });

  test('focus covers the wall and hides the rest, also for an inset guest', () => {
    for (const nest of ['cut', 'inset'] as const) {
      const p = planOf(1152, { nest }, { opened: 'date' });
      const date = p.targets.find((t) => t.id === 'date')!;
      expect(date.box).toEqual([0, 0, p.width, p.height]);
      expect(date.full).toBe(true);
      expect(date.inside).toBeNull();
      expect(p.targets.filter((t) => t.away)).toHaveLength(13);
    }
  });

  test('two inset guests get their own corners', () => {
    const p = planOf(400, { nest: 'inset' }, {}, [
      { id: 'h', size: { w: 4, h: 3 }, cut: { tl: { w: 1, h: 1 }, br: { w: 2, h: 1 } } },
      { id: 'a', size: { w: 1, h: 1 }, slot: 'h' },
      { id: 'b', size: { w: 1, h: 1 }, slot: 'h' },
      { id: 'c', size: { w: 1, h: 1 }, slot: 'h' },
    ]);
    expect(p.targets.map((t) => t.inside?.corner ?? null)).toEqual([null, 'tl', 'br', null]);
    expect(p.owners.filter((o) => o === 'h')).toHaveLength(12);
  });
});

describe('planner', () => {
  const s = resolveSettings();

  test('gives the same plans as plan() while the width changes', () => {
    const planner = createPlanner();
    for (const nest of ['cut', 'inset', 'plain'] as const) {
      for (let width = 1160; width > 500; width -= 7) {
        const input = { specs: DEMO, width, settings: { ...s, nest }, model: createModel() };
        expect(planner(input)).toEqual(planOf(width, { nest }));
      }
    }
  });

  test('notices areas and breaks changed in place', () => {
    const planner = createPlanner();
    const areas: Record<number, AreaGrid> = { 4: [['a', 'a', 'b', 'b']] };
    const breaks: Record<number, number> = { 0: 4 };
    const specs = [
      { id: 'a', area: 'a' },
      { id: 'b', area: 'b' },
    ];
    const settings = resolveSettings({ layout: 'areas' });
    const input = { specs, width: 400, settings, model: createModel(), areas, breaks };
    expect(planner(input).targets[0]!.span).toEqual([2, 1]);
    areas[4] = [['a', 'a', 'a', 'b']];
    expect(planner(input).targets[0]!.span).toEqual([3, 1]);
    const dense = { ...input, settings: s };
    expect(planner(dense).cols).toBe(4);
    breaks[0] = 6;
    expect(planner(dense).cols).toBe(6);
  });

  test('notices specs, settings and the model changed in place', () => {
    const planner = createPlanner();
    const specs = [
      { id: 'a', size: { w: 1, h: 1 } },
      { id: 'b', size: { w: 1, h: 1 } },
    ];
    const model: Model = { ...createModel(), order: ['a', 'b'] };
    const input = { specs, width: 600, settings: resolveSettings(), model };
    const agree = () => {
      const got = planner(input);
      expect(got).toEqual(plan(input));
      return got;
    };
    agree();
    Object.assign(specs[0]!.size, { w: 3, h: 2 });
    expect(agree().targets[0]!.span).toEqual([3, 2]);
    specs.push({ id: 'c', size: { w: 2, h: 2 } });
    expect(agree().targets).toHaveLength(3);
    input.settings.layout = 'columns';
    agree();
    Object.assign(model.sizes, { b: { w: 2, h: 1 } });
    expect(agree().targets[1]!.span).toEqual([2, 1]);
    model.order!.reverse();
    expect(agree().order).toEqual(['b', 'a', 'c']);
  });

  test('a changed result does not leak into the next one', () => {
    const planner = createPlanner();
    const input = { specs: DEMO, width: 600, settings: s, model: createModel() };
    const first = planner(input);
    first.order.reverse();
    first.owners.fill(null);
    first.missing.push('ghost');
    expect(planner(input)).toEqual(plan(input));
  });
});

describe('motion', () => {
  const settings = resolveSettings({ stiff: 170, damp: 0.76, stretch: 0.9, stagger: 14 });

  test('60 and 120 Hz draw the same trajectory', () => {
    for (const nest of ['cut', 'inset'] as const) {
      const s = resolveSettings({ ...settings, nest });
      const [a, b] = [60, 120].map(() => {
        const state = start(planOf(1152, s), s);
        retarget(state, planOf(600, s), s);
        return state;
      }) as [MotionState, MotionState];
      for (let i = 0; i < 180; i++) {
        step(a, 1 / 60, s);
        step(b, 1 / 120, s);
        step(b, 1 / 120, s);
        expect(boxes(a)).toEqual(boxes(b));
        expect(a.moving).toBe(b.moving);
      }
    }
  });

  test('settles on target and goes idle', () => {
    const state = start(planOf(1152, settings), settings);
    expect(state.moving).toBe(false);
    const next = planOf(600, settings);
    retarget(state, next, settings);
    const n = run(state, settings);
    expect(n).toBeGreaterThan(10);
    expect(n).toBeLessThan(200);
    expect(step(state, 1 / 60, settings)).toBe(false);
    state.tiles.forEach((t, i) => expect(t.e.map((s) => s.x)).toEqual(next.targets[i]!.box));
    frames(state, settings);
    expect(frames(state, settings)).toMatchObject({ changed: [], moving: false });
  });

  test('retargeting to the same plan stays idle', () => {
    for (const nest of ['cut', 'inset'] as const) {
      const s = resolveSettings({ ...settings, nest });
      const state = start(planOf(1151, s), s);
      retarget(state, planOf(1151, s), s);
      expect(state.moving).toBe(false);
    }
  });

  test('a long stall is capped at 34 ms', () => {
    const [a, b] = [5, 0.034].map((dt) => {
      const state = start(planOf(1152, settings), settings);
      retarget(state, planOf(600, settings), settings);
      step(state, dt, settings);
      return boxes(state);
    });
    expect(a).toEqual(b);
  });

  test('resting tiles are not redrawn while another one moves', () => {
    const state = start(planOf(1152, settings), settings);
    const before = frames(state, settings).frames;
    pickUp(state, 'vol', 900, 700);
    frames(state, settings);
    dragTo(state, 910, 720, 0);
    step(state, 1 / 60, settings);
    const { frames: after, changed } = frames(state, settings);
    expect(changed).toEqual(['vol']);
    after.forEach((f, i) => f.id !== 'vol' && expect(f).toBe(before[i]));
  });

  test('an inset guest never lags behind its host', () => {
    const s = resolveSettings({ nest: 'inset', inset: 10 });
    const state = start(planOf(1152, s), s);
    const gap = () => {
      const all = frames(state, s).frames;
      const [h, g] = ['clock', 'date'].map((id) => all.find((f) => f.id === id)!) as [any, any];
      const edge = (f: any, side: number) => f.x + f.w / 2 + (side * f.w * f.scale) / 2;
      return (edge(h, 1) - edge(g, 1)) / h.scale;
    };
    expect(gap()).toBeCloseTo(10, 6);
    pickUp(state, 'date', 50, 50);
    expect(state.drag!.id).toBe('clock');
    for (let i = 1; i < 60; i++) {
      dragTo(state, 50 + i * 16, 50 + i * 9, i * 16);
      step(state, 1 / 60, s);
      expect(gap()).toBeCloseTo(10, 6);
    }
    drop(state, s);
    while (step(state, 1 / 60, s)) expect(gap()).toBeCloseTo(10, 6);
  });

  test('switching from cut to inset starts from the visible place', () => {
    const cut = resolveSettings({ nest: 'cut' });
    const inset = resolveSettings({ nest: 'inset' });
    const state = start(planOf(1152, cut), cut);
    const before = boxes(state);
    retarget(state, planOf(1152, inset), inset);
    boxes(state).forEach((b, i) => b.forEach((v, n) => expect(v).toBeCloseTo(before[i]![n]!, 6)));
    run(state, inset);
    const goal = planOf(1152, inset).targets;
    boxes(state).forEach((b, i) => b.forEach((v, n) => expect(v).toBeCloseTo(goal[i]!.box[n]!, 6)));
  });

  test('shift keeps tiles where they are seen', () => {
    const state = start(planOf(1152, settings), settings);
    const x = state.tiles[0]!.e[0]!.x;
    retarget(state, planOf(1152, settings), settings, { shift: 40 });
    expect(state.tiles[0]!.e[0]!.x).toBe(x + 40);
    expect(state.moving).toBe(true);
  });

  test.each([
    ['glide', { stagger: 14 }],
    ['inset', { nest: 'inset', stagger: 14 }],
    ['fold', { travel: 'fold' }],
  ] as [string, Partial<Settings>][])('tiles in motion ride along with a wall that keeps resizing: %s', (_, own) => {
    const s = resolveSettings(own);
    const still = start(planOf(1152, s), s);
    const riding = start(planOf(1152, s), s);
    for (const state of [still, riding]) retarget(state, planOf(700, s), s);
    const fixed = planOf(700, s).targets;
    for (let i = 1; i <= 30; i++) {
      const next = planOf(700 - i * 4, s);
      expect(next.cols).toBe(6);
      retarget(riding, next, s, { ride: true });
      step(still, 1 / 60, s);
      step(riding, 1 / 60, s);
      riding.tiles.forEach((tile, n) => {
        const twin = still.tiles[n]!;
        expect(tile.wait).toBe(twin.wait);
        expect(tile.next === null).toBe(twin.next === null);
        tile.e.forEach((e, k) =>
          expect(Math.abs(e.x - next.targets[n]!.box[k]! - (twin.e[k]!.x - fixed[n]!.box[k]!))).toBeLessThan(0.1),
        );
      });
    }
    run(riding, s);
    const goal = planOf(580, s).targets;
    boxes(riding).forEach((b, n) => b.forEach((v, k) => expect(v).toBeCloseTo(goal[n]!.box[k]!, 6)));
  });

  test('a dragged tile stays under the pointer while the wall resizes', () => {
    const s = resolveSettings();
    const state = start(planOf(700, s), s);
    pickUp(state, 'sky', 100, 100);
    dragTo(state, 180, 160, 0);
    const tile = state.tiles.find((t) => t.id === 'sky')!;
    const to = tile.e.map((e) => e.to);
    retarget(state, planOf(660, s), s, { ride: true });
    expect(tile.e.map((e) => e.to)).toEqual(to);
    drop(state, s);
    run(state, s);
    expect(tile.e.map((e) => e.x)).toEqual(planOf(660, s).targets.find((t) => t.id === 'sky')!.box);
  });

  test('fold shrinks, teleports and unfolds only far travellers', () => {
    const s = resolveSettings({ travel: 'fold' });
    const state = start(planOf(1152, s), s);
    retarget(state, planOf(1152, s, reorder(createModel(), IDS, 'edit', 'clock')), s);
    const tile = state.tiles.find((t) => t.id === 'edit')!;
    const from = tile.e[1]!.x;
    expect(tile.next).not.toBeNull();
    let least = 1;
    const seen = new Set<number>();
    do {
      const f = frames(state, s).frames.find((o) => o.id === 'edit')!;
      least = Math.min(least, f.scale);
      seen.add(f.y);
    } while (step(state, 1 / 60, s));
    expect(least).toBeLessThan(0.12);
    expect([...seen].sort()).toEqual([from, tile.box[1]].sort());
    expect(frames(state, s).frames.find((o) => o.id === 'edit')!.scale).toBe(1);
  });

  test('lift scales with speed and returns to one', () => {
    const s = resolveSettings({ travel: 'lift' });
    const state = start(planOf(1152, s), s);
    retarget(state, planOf(600, s), s);
    let least = 1;
    while (step(state, 1 / 60, s)) least = Math.min(least, ...frames(state, s).frames.map((f) => f.scale));
    expect(least).toBeLessThan(0.99);
    expect(least).toBeGreaterThanOrEqual(0.9);
    expect(frames(state, s).frames.every((f) => f.scale === 1)).toBe(true);
  });

  test('quant steps while moving and lands exactly', () => {
    const s = resolveSettings({ quant: 12, nest: 'plain' });
    const state = start(planOf(1150, s), s);
    const goal = planOf(610, s);
    retarget(state, goal, s);
    step(state, 1 / 60, s);
    for (let i = 0; i < 10; i++) {
      for (const f of frames(state, s).frames)
        if (f.moving) expect(Math.abs(f.x / 12 - Math.round(f.x / 12))).toBeLessThan(1e-9);
      step(state, 1 / 60, s);
    }
    run(state, s);
    frames(state, s).frames.forEach((f, i) => expect(f.x).toBe(goal.targets[i]!.box[0]));
  });

  test('tilt leans towards the pointer and relaxes', () => {
    const s = resolveSettings({ tilt: 3 });
    const state = start(planOf(1152, s), s);
    const [l, t, r] = state.tiles[0]!.box;
    tiltTo(state, 'clock', r, t, s.tilt);
    run(state, s);
    expect(frames(state, s).frames[0]).toMatchObject({ rx: 3, ry: 3 });
    tiltTo(state, null, l, t, s.tilt);
    run(state, s);
    expect(frames(state, s).frames[0]).toMatchObject({ rx: 0, ry: 0 });
  });

  test('moving tiles are those that travel or are dragged, not those that only lean', () => {
    const s = resolveSettings({ nest: 'inset', tilt: 3 });
    const state = start(planOf(1152, s), s);
    tiltTo(state, 'sky', 10, 10, s.tilt);
    expect(state.moving).toBe(true);
    expect(movingTiles(state).size).toBe(0);
    pickUp(state, 'clock', 50, 50);
    expect(movingTiles(state).size).toBe(0);
    dragTo(state, 60, 60, 0);
    expect([...movingTiles(state)]).toEqual(['clock', 'date']);
    run(state, s);
    expect([...movingTiles(state)]).toEqual(['clock', 'date']);
    drop(state, s);
    run(state, s);
    expect(movingTiles(state).size).toBe(0);
    retarget(state, planOf(600, s), s);
    expect(movingTiles(state).size).toBeGreaterThan(10);
  });

  test('state and plan are plain JSON', () => {
    const state = start(planOf(1152, settings), settings);
    pickUp(state, 'sky', 700, 20);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
    const p = planOf(1152, settings);
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
  });
});

describe('interaction', () => {
  const s = resolveSettings();

  test('dragging waits for 4 px, then reorders at most every 220 ms', () => {
    const p = planOf(1152, s);
    const state = start(p, s);
    const at = (id: string) => p.targets.find((t) => t.id === id)!.box;
    const [l, t] = at('sky');
    expect(hitTile(state, l + 20, t + 20)).toBe('sky');
    pickUp(state, 'sky', l + 20, t + 20);
    expect(dragTo(state, l + 22, t + 22, 0)).toBeNull();
    expect(state.drag!.live).toBe(false);
    expect(dragTo(state, 20, 20, 10)).toEqual({ type: 'reorder', id: 'sky', to: 'clock' });
    expect(dragTo(state, 24, 20, 100)).toBeNull();
    expect(dragTo(state, 24, 20, 300)).toEqual({ type: 'reorder', id: 'sky', to: 'clock' });
    expect(drop(state, s)).toBe('sky');
    run(state, s);
    expect(state.tiles.find((o) => o.id === 'sky')!.e.map((e) => e.x)).toEqual(at('sky'));
  });

  test('a cut is not part of its host for hit testing', () => {
    const p = planOf(1152, s);
    const state = start(p, s);
    const [l, t] = p.targets.find((o) => o.id === 'date')!.box;
    expect(hitTile(state, l + 5, t + 5)).toBe('date');
  });

  test('the grip resizes in whole cells and survives replanning', () => {
    let model: Model = createModel();
    const p = planOf(1152, s, model);
    const state = start(p, s);
    const cpu = p.targets.find((t) => t.id === 'cpu')!;
    const [, , r, b] = cpu.box;
    pickUp(state, 'cpu', r, b, true);
    const pitch = p.cw + p.gap;
    expect(dragTo(state, r + pitch, b, 0)).toEqual({ type: 'resize', id: 'cpu', w: 4, h: 2 });
    expect(dragTo(state, r + pitch + 1, b, 16)).toBeNull();
    model = applyDrag(model, p, { type: 'resize', id: 'cpu', w: 4, h: 2 });
    expect(model).toEqual(resize(createModel(), 'cpu', 4, 2, p.cols));
    const next = planOf(1152, s, model);
    retarget(state, next, s);
    const moved = next.targets.find((t) => t.id === 'cpu')!;
    expect(moved.span).toEqual([4, 2]);
    const tile = state.tiles.find((t) => t.id === 'cpu')!;
    expect(tile.e[0]!.to).toBeCloseTo(moved.box[0], 6);
    expect(tile.e[2]!.to - tile.e[0]!.to).toBeCloseTo(moved.box[2] - moved.box[0] + 1, 6);
  });

  test('keyboard moves past guests, resizes and escapes', () => {
    const p = planOf(1152, s);
    const model = setEditing(createModel(), IDS, true);
    expect(model.selected).toBe('clock');
    const moved = pressKey(model, p, 'date', 'ArrowRight');
    expect(moved.order!.indexOf('clock')).toBeGreaterThan(moved.order!.indexOf('mail'));
    expect(pressKey(model, p, 'clock', 'ArrowLeft').order).toBeNull();
    expect(pressKey(model, p, 'cpu', 'ArrowRight', true).sizes).toEqual({ cpu: { w: 4, h: 2 } });
    expect(pressKey(model, p, 'cpu', 'ArrowUp', true).sizes).toEqual({ cpu: { w: 3, h: 1 } });
    expect(pressKey(createModel(), p, 'cpu', 'ArrowUp').order).toBeNull();
    expect(pressKey(openTile(model, 'cpu'), p, 'cpu', 'Escape').opened).toBeNull();
  });

  test('save and load survive JSON', () => {
    const model = resize(reorder(createModel(), IDS, 'vol', 'clock'), 'sky', 3, 3, 12);
    const back = load(createModel(), JSON.parse(JSON.stringify(save(model, IDS))));
    expect(planOf(1152, s, back)).toEqual(planOf(1152, s, model));
    expect(load(back, null).order).toBeNull();
  });

  test('opening is safe to repeat', () => {
    const open = openTile(createModel(), 'cpu');
    expect(open.opened).toBe('cpu');
    expect(openTile(open, 'cpu')).toBe(open);
    expect(openTile(open, null).opened).toBeNull();
    const still = createModel();
    expect(openTile(still, null)).toBe(still);
  });

  test('applyDrag reorders as reorder does', () => {
    for (const model of [createModel(), { ...createModel(), order: ['sky', 'clock'] }]) {
      const p = planOf(1152, s, model);
      expect(applyDrag(model, p, { type: 'reorder', id: 'sky', to: 'vol' })).toEqual(reorder(model, IDS, 'sky', 'vol'));
    }
  });

  test('load keeps only what can be used', () => {
    const order = ['sky', 'clock', 'sky', 5, null, 'sky', 'gone'];
    const sizes = {
      sky: { w: 3, h: 20, extra: true },
      clock: [3, 2],
      cpu: { w: 0, h: 1 },
      vol: { w: 2.5, h: 1 },
      add: null,
      new: '2x2',
    };
    const back = load(createModel(), JSON.parse(JSON.stringify({ order, sizes })));
    expect(back.order).toEqual(['sky', 'clock', 'gone']);
    expect(back.sizes).toEqual({ sky: { w: 3, h: 8 } });
    const targets = planOf(1152, s, back).targets.map((t) => t.id);
    expect(targets.slice(0, 2)).toEqual(['sky', 'clock']);
    expect([...targets].sort()).toEqual([...IDS].sort());
    for (const broken of [null, undefined, 7, 'text', [], { order: 'sky', sizes: 4 }])
      expect(load(back, broken as never)).toEqual(createModel());
  });

  test('a damaged saved width does not blow up a rail', () => {
    const back = load(createModel(), { order: ['sky'], sizes: { sky: { w: 1e9, h: 1 }, vol: { w: 24, h: 1 } } });
    expect(back.sizes).toEqual({ sky: { w: 100, h: 1 }, vol: { w: 24, h: 1 } });
    expect(planOf(1152, { ...s, layout: 'rail' }, back, [{ id: 'sky' }]).cols).toBe(100);
  });

  test('ids that are names of object members have no size of their own', () => {
    const specs: TileSpec[] = ['constructor', '__proto__', 'toString'].map((id) => ({ id, size: { w: 2, h: 1 } }));
    const ids = specs.map((spec) => spec.id);
    const spans = (sizes: Sizes) => planOf(400, {}, { sizes }, specs).targets.map((t) => t.span);
    expect(spans({})).toEqual([
      [2, 1],
      [2, 1],
      [2, 1],
    ]);
    const model = resize(createModel(), '__proto__', 1, 1, 4);
    expect(spans(model.sizes)).toEqual([
      [2, 1],
      [1, 1],
      [2, 1],
    ]);
    const back = load(createModel(), JSON.parse(JSON.stringify(save(model, ids))));
    expect(spans(back.sizes)).toEqual(spans(model.sizes));
  });

  test('an opened tile that leaves is closed, with and without an order', () => {
    for (const order of [null, ['a', 'b']]) {
      const model = { ...createModel(), order, opened: 'a' };
      expect(adopt(model, ['a', 'b'], ['b']).opened).toBeNull();
      expect(adopt(model, ['a', 'b'], ['b', 'a']).opened).toBe('a');
      expect(adopt(model, ['b'], ['b', 'c']).opened).toBe('a');
    }
  });

  test('after a reorder the model still follows tiles that come, go and move in the markup', () => {
    const model = { ...createModel(), order: ['b', 'a', 'c'] };
    const from = ['b', 'a', 'c'];
    expect(adopt(createModel(), from, ['x', 'a']).order).toBeNull();
    expect(adopt(model, from, from)).toBe(model);
    expect(adopt(model, from, ['x', 'b', 'a', 'c']).order).toEqual(['x', 'b', 'a', 'c']);
    expect(adopt(model, from, ['b', 'x', 'y', 'a', 'c']).order).toEqual(['b', 'x', 'y', 'a', 'c']);
    expect(adopt(model, from, ['b', 'c']).order).toEqual(['b', 'c']);
    expect(adopt(model, from, ['c', 'x', 'b']).order).toEqual(['c', 'x', 'b']);
    expect(adopt({ ...model, order: ['b', 'later', 'a', 'c'] }, from, ['b', 'a', 'c', 'later']).order).toEqual([
      'b',
      'later',
      'a',
      'c',
    ]);
    expect(adopt({ ...model, order: ['b'] }, ['b', 'a'], ['b', 'x', 'a']).order).toEqual(['b', 'x', 'a']);
  });
});
