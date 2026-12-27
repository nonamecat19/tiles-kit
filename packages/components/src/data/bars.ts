import { advance, spring } from '@tiles-kit/core/engine';
import type { Spring } from '@tiles-kit/core/engine';
import { calm, readMotion } from '../shared/motion';
import { numberWriter } from '../shared/numbers';
import type { NumberFormat } from '../shared/numbers';
import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export interface BarsItem {
  label: string;
  value: number | null;
}

export type BarsFormat = NumberFormat<[value: number]>;

export interface BarsOptions<T extends BarsItem = BarsItem> {
  data?: readonly T[] | undefined;
  label?: string | undefined;
  look?: 'columns' | 'rows' | undefined;
  format?: BarsFormat | undefined;
  short?: BarsFormat | null | undefined;
  labels?: 'key' | 'all' | 'none' | undefined;
  min?: number | undefined;
  max?: number | undefined;
  highlight?: number | 'last' | 'max' | null | undefined;
  grid?: boolean | undefined;
  mark?: { label: string; value: number } | null | undefined;
  empty?: string | undefined;
  locale?: string | undefined;
  onSelect?: ((item: T, index: number) => void) | undefined;
}

export interface Bars<T extends BarsItem = BarsItem> extends Widget<HTMLElement, BarsOptions<T>> {
  readonly data: readonly T[];
}

interface Row {
  li: HTMLLIElement;
  label: HTMLSpanElement;
  value: HTMLSpanElement;
  short: HTMLSpanElement;
  hit: HTMLButtonElement | null;
  at: Spring;
  wait: number;
}

const SPEC = { name: 'bars', expected: 'an HTML element', accepts: () => true };

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const niceStep = (span: number, parts: number): number => {
  const raw = span / parts;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
};

export function bars<T extends BarsItem = BarsItem>(target: HTMLElement | string, options?: BarsOptions<T>): Bars<T> {
  return widget<HTMLElement, BarsOptions<T>, Bars<T>>(SPEC, target, options, (life) => {
    const { el, signal, attr, on } = life;
    const doc = el.ownerDocument;
    const source = el.querySelector<HTMLElement>('[data-part="plot"]');
    const caption = el.querySelector<HTMLElement>('figcaption');
    const looked = el.getAttribute('data-look');
    const plot = doc.createElement('ul');
    const rows: Row[] = [];
    const size = { now: 0 };
    const zero = spring(0);
    let extras: HTMLLIElement[] = [];
    let data: readonly T[] = [];
    let current = 0;
    let frame = 0;
    let last = 0;
    let fresh = true;

    plot.setAttribute('data-part', 'plot');
    plot.setAttribute('role', 'list');

    const span = (part: string) => {
      const node = doc.createElement('span');
      if (part) node.setAttribute('data-part', part);
      return node;
    };
    const flat = () => (life.options.look ?? looked) === 'rows';
    const backward = () => getComputedStyle(plot).direction === 'rtl';
    const stop = (row: Row): HTMLElement => row.hit ?? row.li;
    const writer = (format: BarsFormat | undefined) => {
      if (typeof format === 'function') return format;
      return numberWriter(format, life.options.locale ?? (doc.documentElement.lang || undefined));
    };

    const make = (): Row => {
      const li = doc.createElement('li');
      li.setAttribute('data-part', 'bar');
      const label = span('label');
      const value = span('value');
      const short = span('short');
      short.setAttribute('aria-hidden', 'true');
      li.append(label, ' ', value);
      return { li, label, value, short, hit: null, at: spring(zero.x), wait: 0 };
    };

    const paint = () => {
      const edge = size.now || 1;
      const quant = readMotion(getComputedStyle(el)).quant;
      const snap = (s: Spring) => (quant && s.x !== s.to ? Math.round(s.x / quant) * quant : s.x) / edge;
      const base = snap(zero);
      plot.style.setProperty('--tk-zero', String(+base.toFixed(4)));
      for (const row of rows) {
        const to = snap(row.at);
        row.li.style.setProperty('--tk-to', String(+Math.max(0, to).toFixed(4)));
        row.li.toggleAttribute('data-negative', to < base - 1e-6);
      }
    };
    const settle = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const s of [zero, ...rows.map((r) => r.at)]) {
        s.x = s.to;
        s.v = 0;
      }
      paint();
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const { stiff, damp } = readMotion(getComputedStyle(el));
      let moving = advance(zero, dt, stiff, damp);
      for (const row of rows) {
        if (row.wait > 0) {
          row.wait -= dt * 1000;
          moving = true;
        } else moving = advance(row.at, dt, stiff, damp) || moving;
      }
      paint();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const place = (row: Row | undefined) => {
      if (!row) return;
      current = rows.indexOf(row);
      for (const each of rows) stop(each).tabIndex = each === row ? 0 : -1;
    };

    const fit = () => {
      plot.removeAttribute('data-thin');
      for (const { li } of rows) {
        li.removeAttribute('data-skip');
        li.removeAttribute('data-cut');
      }
      if (!rows.length || !plot.clientWidth) return;
      const wide = rows.map(({ label }) => [label.scrollWidth, label.clientWidth] as const);
      const step = flat() ? 0 : rows[0]!.li.clientWidth + parseFloat(getComputedStyle(plot).columnGap || '0');
      const long = Math.max(...wide.map(([full]) => full));
      const every =
        !flat() && rows.length > 12 && wide.some(([full, box]) => full > box) ? Math.ceil((long + 14) / step) : 1;
      plot.toggleAttribute('data-thin', every > 1);
      rows.forEach((row, i) => {
        const hidden = every > 1 && i % every !== Math.floor(((rows.length - 1) % every) / 2);
        row.li.toggleAttribute('data-skip', hidden);
        row.li.toggleAttribute('data-cut', hidden || (every === 1 && wide[i]![0] > wide[i]![1]));
      });
      const mode = life.options.labels ?? (flat() ? 'all' : 'key');
      const shown = (row: Row) => (row.li.hasAttribute('data-short') ? row.short : row.value);
      const crowded = !flat() && mode === 'all' && rows.some((row) => shown(row).offsetWidth + 4 > step);
      const values = data.map((d) => (isNumber(d.value) ? d.value : -Infinity));
      const top = values.indexOf(Math.max(...values));
      rows.forEach((row, i) => {
        const known = isNumber(data[i]!.value);
        row.li.toggleAttribute(
          'data-key',
          mode !== 'none' &&
            (mode === 'all' && !crowded ? known || flat() : known && (i === top || row.li.hasAttribute('data-hot'))),
        );
      });
      const hot = rows.findIndex(({ li }) => li.hasAttribute('data-hot'));
      if (!flat() && hot >= 0 && hot !== top && rows[top] && mode !== 'none' && (mode === 'key' || crowded)) {
        const a = shown(rows[top]!).getBoundingClientRect();
        const b = shown(rows[hot]!).getBoundingClientRect();
        if (a.left < b.right + 4 && b.left < a.right + 4) rows[top]!.li.removeAttribute('data-key');
      }
    };

    const render = () => {
      const all = life.options;
      const { mark = null, empty = 'No data' } = all;
      const full = writer(all.format);
      const brief = all.short ? writer(all.short) : null;
      const numbers = data.map((d) => d.value).filter(isNumber);
      let low = all.min ?? Math.min(0, ...numbers, mark?.value ?? 0);
      let high = all.max ?? Math.max(0, ...numbers, mark?.value ?? 0);
      if (high <= low) high = low + 1;
      const marks: number[] = [];
      if (all.grid) {
        const step = niceStep(high - low, 4);
        if (all.min === undefined) low = Math.floor(low / step + 1e-9) * step;
        if (all.max === undefined) high = Math.ceil(high / step - 1e-9) * step;
        for (let i = Math.ceil(low / step - 1e-9); i * step <= high + step * 1e-6; i++)
          marks.push(+(i * step).toPrecision(12));
      }
      const part = (value: number) => Math.min(1, Math.max(0, (value - low) / (high - low)));
      const hot =
        all.highlight === 'last'
          ? data.length - 1
          : all.highlight === 'max'
            ? data.findIndex((d) => d.value === Math.max(...numbers))
            : (all.highlight ?? -1);
      const active = doc.activeElement;
      const held = rows.findIndex((row) => row.li.contains(active));

      attr(el, 'data-live', '');
      attr(el, 'data-look', flat() ? 'rows' : null);
      if (caption && !all.label) {
        if (!caption.id) attr(caption, 'id', life.id);
        plot.setAttribute('aria-labelledby', caption.id);
        plot.removeAttribute('aria-label');
      } else {
        plot.removeAttribute('aria-labelledby');
        if (all.label) plot.setAttribute('aria-label', all.label);
      }
      plot.style.setProperty('--tk-n', String(Math.max(1, data.length)));
      plot.toggleAttribute('data-ticks', marks.length > 0);
      plot.toggleAttribute('data-marked', mark !== null);
      plot.toggleAttribute(
        'data-negatives',
        numbers.some((n) => n < 0),
      );

      while (rows.length > data.length) rows.pop()!.li.remove();
      while (rows.length < data.length) rows.push(make());
      const shift = (flat() ? mark !== null : marks.length > 0) ? 2 : 1;
      const reverse = !flat() && backward();
      data.forEach((item, i) => {
        const row = rows[i]!;
        const has = isNumber(item.value);
        const words = has ? full(item.value!) : empty;
        row.label.textContent = item.label;
        row.value.textContent = words;
        row.value.setAttribute('data-name', item.label);
        row.li.toggleAttribute('data-empty', !has);
        row.li.toggleAttribute('data-hot', i === hot);
        row.li.toggleAttribute('data-short', brief !== null && has);
        if (brief && has) {
          row.short.textContent = brief(item.value!);
          row.li.append(row.short);
        } else row.short.remove();
        const middle = (i + 0.5) / data.length;
        row.li.style.setProperty('--tk-col', String(i + shift));
        row.li.style.setProperty('--tk-at', String(+(reverse ? 1 - middle : middle).toFixed(3)));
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
        for (const node of [row.label, row.value]) {
          if (row.hit) node.setAttribute('aria-hidden', 'true');
          else node.removeAttribute('aria-hidden');
        }
        stop(row).setAttribute('aria-label', `${item.label}: ${words}`);
      });

      for (const node of extras) node.remove();
      const line = (kind: string, value: number, ...text: string[]) => {
        const li = doc.createElement('li');
        li.setAttribute('data-part', kind);
        li.style.setProperty('--tk-to', String(+part(value).toFixed(4)));
        const box = span('');
        box.append(
          ...text
            .map((words) => Object.assign(doc.createElement('span'), { textContent: words }))
            .flatMap((node, i) => (i ? [' ', node] : [node])),
        );
        li.append(box);
        return li;
      };
      const axis = brief ?? full;
      const ticks = marks.map((value) => line('tick', value, axis(value)));
      for (const li of ticks) li.setAttribute('aria-hidden', 'true');
      const after = mark ? [line('mark', mark.value, mark.label, axis(mark.value))] : [];
      if (!data.length) {
        const none = doc.createElement('li');
        none.setAttribute('data-part', 'none');
        none.textContent = empty;
        after.push(none);
      }
      extras = [...ticks, ...after];
      plot.prepend(...ticks);
      rows.forEach((row, i) => {
        const next = rows[i - 1]?.li ?? ticks.at(-1) ?? null;
        if (row.li.parentNode !== plot || row.li.previousElementSibling !== next)
          next ? next.after(row.li) : plot.prepend(row.li);
      });
      plot.append(...after);

      if (held >= data.length && rows.length) {
        place(rows.at(-1));
        stop(rows.at(-1)!).focus({ preventScroll: true });
      } else place(rows[Math.min(current, rows.length - 1)]);
      if (held >= 0 && held < rows.length && doc.activeElement !== active)
        stop(rows[held]!).focus({ preventScroll: true });

      const edge = Math.max(1, flat() ? plot.clientWidth : plot.clientHeight);
      const ratio = size.now ? edge / size.now : 1;
      const motion = getComputedStyle(el);
      const stagger = Math.min(
        parseFloat(motion.getPropertyValue('--tk-stagger')) || 0,
        240 / Math.max(1, rows.length),
      );
      size.now = edge;
      zero.x *= ratio;
      zero.to = part(0) * edge;
      if (fresh) zero.x = zero.to;
      data.forEach((item, i) => {
        const row = rows[i]!;
        row.at.x = fresh ? zero.x : row.at.x * ratio;
        row.at.to = isNumber(item.value) ? part(item.value) * edge : zero.to;
        row.wait = fresh ? i * stagger : 0;
      });
      fresh = false;
      fit();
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
      [...(source?.querySelectorAll<HTMLElement>('[data-part="bar"]') ?? [])].map((li) => {
        const raw = li.getAttribute('data-value');
        return {
          label: li.querySelector('[data-part="label"]')?.textContent?.trim() ?? '',
          value: raw === null || raw === '' ? null : Number(raw),
        } as T;
      });

    on(plot, 'keydown', (e) => {
      if (e.key === 'Escape') {
        plot.setAttribute('data-quiet', '');
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const at = rows.findIndex((row) => row.li.contains(e.target as Node));
      if (at < 0) return;
      const [back, forth] = flat()
        ? ['ArrowUp', 'ArrowDown']
        : backward()
          ? ['ArrowRight', 'ArrowLeft']
          : ['ArrowLeft', 'ArrowRight'];
      const to =
        e.key === back
          ? at - 1
          : e.key === forth
            ? at + 1
            : e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? rows.length - 1
                : null;
      if (to === null) return;
      e.preventDefault();
      const row = rows[Math.min(rows.length - 1, Math.max(0, to))]!;
      place(row);
      stop(row).focus();
    });
    on(plot, 'focusin', (e) => {
      plot.removeAttribute('data-quiet');
      place(rows.find((row) => row.li.contains(e.target as Node)));
    });
    on(plot, 'pointerover', () => plot.removeAttribute('data-quiet'));
    on(plot, 'click', (e) => {
      const at = rows.findIndex((row) => row.hit !== null && row.hit === e.target);
      if (at >= 0) life.options.onSelect?.(data[at]!, at);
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
    watch.observe(plot);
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
