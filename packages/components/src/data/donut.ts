import { advance, spring } from '@tiles-kit/core/engine';
import type { Spring } from '@tiles-kit/core/engine';
import { calm, readMotion } from '../shared/motion';
import { numberWriter } from '../shared/numbers';
import type { NumberFormat } from '../shared/numbers';
import { TONES } from '../shared/vocabulary';
import type { Tone } from '../shared/vocabulary';
import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { HOLE, TURN, arcShape } from './arc';

export interface DonutItem {
  label: string;
  value: number | null;
  tone?: Tone | undefined;
}

export type DonutFormat = NumberFormat<[value: number]>;

export interface DonutCenter {
  value?: string | undefined;
  label?: string | undefined;
}

export interface DonutOptions<T extends DonutItem = DonutItem> {
  data?: readonly T[] | undefined;
  label?: string | undefined;
  look?: 'ring' | 'pie' | undefined;
  format?: DonutFormat | undefined;
  locale?: string | undefined;
  empty?: string | undefined;
  center?: DonutCenter | null | undefined;
  legend?: boolean | undefined;
  selected?: number | null | undefined;
  onSelect?: ((item: T, index: number) => void) | undefined;
}

export interface Donut<T extends DonutItem = DonutItem> extends Widget<HTMLElement, DonutOptions<T>> {
  readonly data: readonly T[];
}

export interface DonutRow {
  label: string;
  tone: Tone | undefined;
  slot: number;
  text: string;
  percent: string;
  name: string;
  from: number;
  to: number;
  fill: string;
  edge: string;
}

export interface DonutView {
  total: number;
  rows: DonutRow[];
}

interface Row {
  li: HTMLLIElement;
  swatch: HTMLSpanElement;
  label: HTMLSpanElement;
  value: HTMLSpanElement;
  share: HTMLSpanElement;
  arc: HTMLSpanElement;
  hit: HTMLButtonElement | null;
  size: Spring;
}

const SPEC = { name: 'donut', expected: 'an HTML element', accepts: () => true };
const SLOTS = 8;
const LEAST = 0.01;
const UNITS = 200;

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const drawnShares = (shares: readonly number[]): number[] => {
  const shown = shares.filter((share) => share > 0);
  const least = Math.min(LEAST, 0.5 / Math.max(1, shown.length));
  const small = shown.filter((share) => share < least);
  const rest = 1 - small.reduce((sum, share) => sum + share, 0);
  const scale = small.length < shown.length ? (1 - small.length * least) / rest : 1;
  return shares.map((share) => (share <= 0 ? 0 : share < least ? least : share * scale));
};

const slotsOf = (shares: readonly number[]): number[] => {
  const slots = shares.map((_, i) => i % SLOTS);
  const shown = shares.flatMap((share, i) => (share > 0 ? [i] : []));
  shown.forEach((index, n) => {
    if (!n) return;
    const near = [slots[shown[n - 1]!], n === shown.length - 1 ? slots[shown[0]!] : undefined];
    while (near.includes(slots[index]!)) slots[index] = (slots[index]! + 1) % SLOTS;
  });
  return slots;
};

export function donutView({
  data = [],
  look,
  format,
  locale,
  empty = 'No data',
  selected,
}: Pick<DonutOptions, 'data' | 'look' | 'format' | 'locale' | 'empty' | 'selected'>): DonutView {
  const write = typeof format === 'function' ? format : numberWriter(format, locale);
  const percent = numberWriter({ style: 'percent', maximumFractionDigits: 0 }, locale);
  const values = data.map(({ value }) => (isNumber(value) && value > 0 ? value : 0));
  const top = Math.max(0, ...values);
  const parts = values.map((value) => (top ? value / top : 0));
  const sum = parts.reduce((all, part) => all + part, 0);
  const shares = parts.map((part) => (sum ? part / sum : 0));
  const slots = slotsOf(shares);
  const drawn = drawnShares(shares);
  const part = (share: number) =>
    share > 0 && share < 0.01 ? `<${percent(0.01)}` : share > 0.99 && share < 1 ? `>${percent(0.99)}` : percent(share);
  let from = 0;
  const rows = data.map(({ label, value, tone }, i): DonutRow => {
    const known = isNumber(value);
    const text = known ? write(value) : empty;
    const share = known && value >= 0 && sum ? part(shares[i]!) : '';
    const start = from;
    from = Math.min(1, from + drawn[i]!);
    const shape = drawn[i]! > 0 ? arcShape(look === 'pie', start, from, { thick: i === selected }) : null;
    return {
      label,
      tone,
      slot: slots[i]! + 1,
      text,
      percent: share,
      name: `${label}: ${text}${share && `, ${share}`}`,
      from: start,
      to: from,
      fill: shape?.fill ?? '',
      edge: shape?.edge ?? '',
    };
  });
  return { total: values.reduce((all, value) => all + value, 0), rows };
}

export function donut<T extends DonutItem = DonutItem>(
  target: HTMLElement | string,
  options?: DonutOptions<T>,
): Donut<T> {
  return widget<HTMLElement, DonutOptions<T>, Donut<T>>(SPEC, target, options, (life) => {
    const { el, signal, attr, on } = life;
    const doc = el.ownerDocument;
    const source = el.querySelector<HTMLElement>('[data-part="plot"]');
    const caption = el.querySelector<HTMLElement>('figcaption');
    const markup = {
      look: el.getAttribute('data-look'),
      legend: el.getAttribute('data-legend') !== 'off',
      center: source?.querySelector('[data-part="center"]') ?? null,
    };

    const node = <K extends 'div' | 'span' | 'ul' | 'li'>(tag: K, part: string) => {
      const made = doc.createElement(tag);
      made.setAttribute('data-part', part);
      return made;
    };
    const plot = node('div', 'plot');
    const disc = node('div', 'disc');
    const list = node('ul', 'legend');
    const tip = node('span', 'tip');
    const rows: Row[] = [];
    let middle: HTMLElement | null = null;
    let data: readonly T[] = [];
    let view: DonutView = { total: 0, rows: [] };
    let current = 0;
    let hovered = -1;
    let focused = -1;
    let quiet = false;
    let width: number | undefined;
    let frame = 0;
    let last = 0;

    list.setAttribute('role', 'list');
    tip.setAttribute('aria-hidden', 'true');
    disc.append(tip);
    plot.append(disc, list);

    const isPie = () => (life.options.look ?? markup.look) === 'pie';
    const isBare = () => !(life.options.legend ?? markup.legend) || plot.hasAttribute('data-tight');
    const stop = (row: Row): HTMLElement => row.hit ?? row.li;
    const rowOf = (target: EventTarget | null) => rows.findIndex((row) => row.li.contains(target as Node));

    const make = (): Row => {
      const li = node('li', 'item');
      const [swatch, label, value, share] = (['swatch', 'label', 'value', 'share'] as const).map((part) =>
        node('span', part),
      ) as [HTMLSpanElement, HTMLSpanElement, HTMLSpanElement, HTMLSpanElement];
      li.append(swatch, label, ' ', value, ' ', share);
      return { li, swatch, label, value, share, arc: node('span', 'arc'), hit: null, size: spring(0) };
    };

    const paint = () => {
      const { quant } = readMotion(getComputedStyle(el));
      const sizes = rows.map(({ size }) =>
        Math.max(0, quant && size.x !== size.to ? Math.round(size.x / quant) * quant : size.x),
      );
      const whole = Math.max(
        UNITS,
        sizes.reduce((sum, size) => sum + size, 0),
      );
      const active = hovered >= 0 ? hovered : focused;
      let from = 0;
      rows.forEach(({ arc, li }, i) => {
        const to = from + sizes[i]! / whole;
        const shape = arcShape(isPie(), from, to, {
          lift: i === active,
          thick: i === life.options.selected,
          width,
        });
        from = to;
        arc.style.setProperty('--tk-fill', shape.fill || 'inset(50%)');
        arc.style.setProperty('--tk-edge', shape.edge || 'inset(50%)');
        arc.toggleAttribute('data-active', i === active);
        li.toggleAttribute('data-active', i === active);
      });
    };

    const point = () => {
      const active = hovered >= 0 ? hovered : focused;
      const row = view.rows[active];
      const isShown = row !== undefined && isBare() && !quiet;
      tip.toggleAttribute('data-shown', isShown);
      if (!isShown) return;
      const strong = doc.createElement('b');
      strong.textContent = [row.text, row.percent].filter(Boolean).join(' · ');
      tip.replaceChildren(`${row.label} `, strong);
      const angle = ((row.from + row.to) / 2) * TURN;
      const reach = row.to > row.from ? 38 : 0;
      tip.style.left = `${(50 + reach * Math.sin(angle)).toFixed(2)}%`;
      tip.style.top = `${(50 - reach * Math.cos(angle)).toFixed(2)}%`;
      tip.style.translate = '-50% -50%';
      const box = tip.getBoundingClientRect();
      const room = el.getBoundingClientRect();
      const slide = Math.max(room.left - box.left, Math.min(0, room.right - box.right));
      tip.style.translate = `calc(-50% + ${slide.toFixed(1)}px) -50%`;
    };

    const show = () => {
      paint();
      point();
    };

    const settle = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const { size } of rows) {
        size.x = size.to;
        size.v = 0;
      }
      paint();
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const { stiff, damp } = readMotion(getComputedStyle(el));
      let moving = false;
      for (const { size } of rows) moving = advance(size, dt, stiff, damp) || moving;
      paint();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const place = (row: Row | undefined) => {
      if (row) current = rows.indexOf(row);
      const canStop = isBare() || Boolean(life.options.onSelect);
      for (const each of rows) {
        if (canStop) stop(each).tabIndex = each === row ? 0 : -1;
        else each.li.removeAttribute('tabindex');
      }
    };

    const fit = () => {
      plot.removeAttribute('data-tight');
      const [a, b] = [disc.getBoundingClientRect(), list.getBoundingClientRect()];
      if (b.height && Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top) > plot.clientHeight + 1)
        plot.setAttribute('data-tight', '');
      place(rows[Math.min(current, rows.length - 1)]);
      const next = disc.clientWidth || undefined;
      if (next !== width) {
        width = next;
        paint();
      }
      point();
    };

    const drawMiddle = () => {
      const { center, empty = 'No data' } = life.options;
      const isEmpty = !(view.total > 0);
      let next: HTMLElement | null = null;
      if (isEmpty) {
        next = node('div', 'none');
        next.textContent = empty;
      } else if (!isPie()) {
        if (center && (center.value || center.label)) {
          next = node('div', 'center');
          for (const part of ['value', 'label'] as const) {
            const text = center[part];
            if (!text) continue;
            const line = node('span', part);
            line.textContent = text;
            if (part === 'value') line.style.setProperty('--tk-n', String([...text].length));
            if (next.childNodes.length) next.append(' ');
            next.append(line);
          }
        } else if (center === undefined && markup.center) next = markup.center.cloneNode(true) as HTMLElement;
      }
      if (middle && next?.isEqualNode(middle)) return;
      middle?.remove();
      middle = next;
      if (next) disc.insertBefore(next, tip);
    };

    const render = () => {
      const all = life.options;
      const next = donutView({
        ...all,
        data,
        look: isPie() ? 'pie' : 'ring',
        locale: all.locale ?? (doc.documentElement.lang || undefined),
      });
      view = next;
      const active = doc.activeElement;
      const held = rows.findIndex((row) => row.li.contains(active));

      attr(el, 'data-live', '');
      attr(el, 'data-look', isPie() ? 'pie' : null);
      attr(el, 'data-legend', (all.legend ?? markup.legend) ? null : 'off');
      if (caption && !all.label) {
        if (!caption.id) attr(caption, 'id', life.id);
        list.setAttribute('aria-labelledby', caption.id);
        list.removeAttribute('aria-label');
      } else {
        list.removeAttribute('aria-labelledby');
        if (all.label) list.setAttribute('aria-label', all.label);
        else list.removeAttribute('aria-label');
      }
      list.toggleAttribute('hidden', !data.length);
      disc.toggleAttribute('data-empty', !(next.total > 0));
      disc.toggleAttribute('data-pick', Boolean(all.onSelect));

      while (rows.length > data.length) {
        const gone = rows.pop()!;
        gone.li.remove();
        gone.arc.remove();
      }
      while (rows.length < data.length) {
        const row = make();
        rows.push(row);
        list.append(row.li);
        disc.insertBefore(row.arc, middle ?? tip);
      }
      hovered = Math.min(hovered, data.length - 1);
      focused = Math.min(focused, data.length - 1);

      next.rows.forEach((item, i) => {
        const row = rows[i]!;
        row.label.textContent = item.label;
        row.value.textContent = item.text;
        row.share.textContent = item.percent;
        for (const paper of [row.swatch, row.arc]) {
          paper.setAttribute('data-slot', String(item.slot));
          if (item.tone && TONES.includes(item.tone)) paper.setAttribute('data-tone', item.tone);
          else paper.removeAttribute('data-tone');
        }
        const isSelected = i === all.selected;
        row.li.toggleAttribute('data-selected', isSelected);
        row.li.toggleAttribute('data-empty', !(item.to > item.from));
        if (all.onSelect && !row.hit) {
          row.hit = doc.createElement('button');
          row.hit.type = 'button';
          row.hit.setAttribute('data-part', 'hit');
          row.li.append(row.hit);
          row.li.removeAttribute('tabindex');
          row.li.removeAttribute('aria-label');
        } else if (!all.onSelect && row.hit) {
          row.hit.remove();
          row.hit = null;
        }
        for (const text of [row.label, row.value, row.share]) {
          if (row.hit) text.setAttribute('aria-hidden', 'true');
          else text.removeAttribute('aria-hidden');
        }
        stop(row).setAttribute('aria-label', item.name);
        if (row.hit && all.selected !== undefined) row.hit.setAttribute('aria-pressed', String(isSelected));
        else row.hit?.removeAttribute('aria-pressed');
        if (!row.hit && isSelected) row.li.setAttribute('aria-current', 'true');
        else row.li.removeAttribute('aria-current');
        row.size.to = (item.to - item.from) * UNITS;
      });
      drawMiddle();
      fit();

      const back = rows[Math.min(held, rows.length - 1)];
      if (back && doc.activeElement !== stop(back)) {
        place(back);
        stop(back).focus({ preventScroll: true });
      }
      if (doc.hidden || !el.isConnected || calm()) settle();
      else {
        paint();
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(tick);
        }
      }
    };

    const read = (): T[] =>
      [...(source?.querySelectorAll<HTMLElement>('[data-part="item"]') ?? [])].map((li) => {
        const raw = li.getAttribute('data-value');
        const tone = li.querySelector('[data-part="swatch"]')?.getAttribute('data-tone');
        return {
          label: li.querySelector('[data-part="label"]')?.textContent?.trim() ?? '',
          value: raw === null || raw === '' ? null : Number(raw),
          ...(tone ? { tone } : null),
        } as T;
      });

    const under = (e: MouseEvent): number => {
      const box = disc.getBoundingClientRect();
      const x = ((e.clientX - box.left) / (box.width || 1)) * 100 - 50;
      const y = ((e.clientY - box.top) / (box.height || 1)) * 100 - 50;
      const reach = Math.hypot(x, y);
      if (reach > 50 || (!isPie() && reach < HOLE)) return -1;
      const turn = (Math.atan2(x, -y) / TURN + 1) % 1;
      return view.rows.findIndex(({ from, to }) => to > from && turn >= from && turn <= to);
    };
    const hover = (index: number) => {
      if (index === hovered && !quiet) return;
      hovered = index;
      quiet = false;
      show();
    };
    const pick = (index: number) => {
      const item = data[index];
      if (item) life.options.onSelect?.(item, index);
    };

    for (const type of ['pointermove', 'pointerdown'] as const)
      on(disc, type, (e) => {
        const index = under(e);
        disc.toggleAttribute('data-over', index >= 0);
        hover(index);
      });
    on(disc, 'pointerleave', () => hover(-1));
    on(disc, 'click', (e) => pick(under(e)));
    on(list, 'pointerover', (e) => hover(rowOf(e.target)));
    on(list, 'pointerleave', () => hover(-1));
    on(list, 'click', (e) => pick(rows.findIndex((row) => row.hit !== null && row.hit === e.target)));
    on(list, 'focusin', (e) => {
      focused = rowOf(e.target);
      quiet = false;
      place(rows[focused]);
      show();
    });
    on(list, 'focusout', () => {
      focused = -1;
      show();
    });
    on(list, 'keydown', (e) => {
      if (e.key === 'Escape') {
        quiet = true;
        point();
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const index = rowOf(e.target);
      if (index < 0) return;
      const isBackward = getComputedStyle(plot).direction === 'rtl';
      const to = {
        ArrowUp: index - 1,
        ArrowDown: index + 1,
        ArrowLeft: isBackward ? index + 1 : index - 1,
        ArrowRight: isBackward ? index - 1 : index + 1,
        Home: 0,
        End: rows.length - 1,
      }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const row = rows[Math.min(rows.length - 1, Math.max(0, to))]!;
      place(row);
      stop(row).focus();
    });

    const load = () => {
      data = (life.options.data ?? read()).map((item) => ({ ...item }));
    };
    load();
    if (source) source.replaceWith(plot);
    else el.append(plot);
    life.undo(() => {
      cancelAnimationFrame(frame);
      if (source) plot.replaceWith(source);
      else plot.remove();
    });
    render();
    let seen = false;
    const watch = new ResizeObserver(() => {
      if (seen) fit();
      seen = true;
    });
    watch.observe(el);
    life.undo(() => watch.disconnect());
    void doc.fonts?.ready.then(() => {
      if (!signal.aborted) fit();
    });

    return {
      own: {
        get data() {
          return data;
        },
      },
      apply(changed) {
        if ('data' in changed) load();
        render();
      },
    };
  });
}
