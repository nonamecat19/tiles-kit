import type { BoxShadow, Color, DropShadow, FillLayer, Live, Num, Paint, PointerNum, Stop } from './types';

const fail = (what: string, text: string): never => {
  throw new Error(`tiles-kit: cannot read ${what} "${text}"`);
};

export function split(text: string, by: ',' | ' ' | '/'): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = '';
  let part = '';
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (!quote && depth === 0 && (ch === by || (by === ' ' && /\s/.test(ch)))) {
      out.push(part.trim());
      part = '';
    } else part += ch;
  }
  out.push(part.trim());
  return out.filter((p) => p !== '');
}

function call(text: string): { name: string; body: string } | null {
  const m = /^([a-z-]+)\(([\s\S]*)\)$/i.exec(text);
  if (!m) return null;
  let depth = 0;
  for (const ch of m[2]!) {
    if (ch === '(') depth++;
    if (ch === ')' && --depth < 0) return null;
  }
  return { name: m[1]!.toLowerCase(), body: m[2]!.trim() };
}

const KEYS = ['base', 'pct', 'mx', 'my', 'hue'] as const;
const live = (v: Partial<Live>): Live => ({ base: 0, ...v });
const mix = (a: Live, b: Live, k: number): Live => {
  const out: Live = { base: 0 };
  for (const key of KEYS) {
    const v = (a[key] ?? 0) + (b[key] ?? 0) * k;
    if (v || key === 'base') out[key] = v;
  }
  return out;
};
const times = (a: Live, k: number): Live => mix({ base: 0 }, a, k);
const flat = (a: Live) => KEYS.every((key) => key === 'base' || !a[key]);
const round = (n: number) => Number(n.toFixed(6));
const tidy = (a: Live): Num => {
  if (flat(a)) return round(a.base);
  const out: Live = { base: round(a.base) };
  for (const key of KEYS) if (key !== 'base' && a[key]) out[key] = round(a[key]!);
  return out;
};

const LIVE_VARS: Record<string, Live> = {
  '--tk-mx': { base: 0, mx: 1 },
  '--tk-my': { base: 0, my: 1 },
  '--tk-hue': { base: 0, hue: 1 },
};
export const isLive = (name: string): boolean => name in LIVE_VARS || name === '--tk-px' || name === '--tk-py';

function math(text: string): Live {
  const tokens =
    text.match(/var\(--[a-z0-9-]+(?:,[^()]*)?\)|calc(?=\()|\d*\.?\d+(?:e-?\d+)?(?:[a-z]+|%)?|[-+*/()]/gi) ?? [];
  if (tokens.join('').replace(/\s+/g, '') !== text.replace(/\s+/g, '')) fail('number', text);
  let i = 0;
  const atom = (): Live => {
    const t = tokens[i++];
    if (t === undefined) return fail('number', text);
    if (t === '-') return times(atom(), -1);
    if (t === '+') return atom();
    if (t === 'calc') return atom();
    if (t === '(') {
      const v = sum();
      if (tokens[i++] !== ')') fail('number', text);
      return v;
    }
    if (t.startsWith('var(')) {
      const name = /--[a-z0-9-]+/.exec(t)![0];
      return LIVE_VARS[name] ?? fail('live variable', name);
    }
    const m = /^([\d.]+(?:e-?\d+)?)([a-z%]*)$/i.exec(t);
    if (!m) return fail('number', text);
    const n = Number(m[1]);
    const unit = m[2]!;
    if (unit === '%') return live({ pct: n });
    if (unit === 'turn') return live({ base: n * 360 });
    if (unit === 'ms') return live({ base: n / 1000 });
    if (!['', 'px', 'deg', 'em', 's'].includes(unit)) fail('unit', t);
    return live({ base: n });
  };
  const product = (): Live => {
    let a = atom();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++];
      const b = atom();
      if (op === '/') a = flat(b) ? times(a, 1 / b.base) : fail('division', text);
      else if (flat(b)) a = times(a, b.base);
      else if (flat(a)) a = times(b, a.base);
      else fail('product of two live values', text);
    }
    return a;
  };
  const sum = (): Live => {
    let a = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const sign = tokens[i++] === '-' ? -1 : 1;
      a = mix(a, product(), sign);
    }
    return a;
  };
  const out = sum();
  if (i !== tokens.length) fail('number', text);
  return out;
}

export const parseNum = (text: string): Num => tidy(math(text));

export function parseFixed(text: string): number {
  const n = parseNum(text);
  return typeof n === 'number' ? n : fail('fixed number', text);
}

function parsePointer(text: string): PointerNum {
  const m = /^var\(--tk-p([xy])(?:,(.+))?\)$/.exec(text);
  return m ? { pointer: m[1] as 'x' | 'y', rest: parseNum(m[2] ?? '0') } : parseNum(text);
}

const hex2 = (n: number) =>
  Math.round(Math.min(255, Math.max(0, n)))
    .toString(16)
    .padStart(2, '0');

export function isColor(text: string): boolean {
  return (
    /^(#[0-9a-f]{3,8}|transparent|currentcolor|white|black)$/i.test(text) || /^(rgba?|oklch|color-mix)\(/i.test(text)
  );
}

export function parseColor(text: string): Color {
  const t = text.toLowerCase();
  if (t === 'transparent') return '#00000000';
  if (t === 'currentcolor') return { ink: 1 };
  if (t === 'white') return '#ffffff';
  if (t === 'black') return '#000000';
  if (/^#[0-9a-f]+$/.test(t)) {
    if (t.length === 4 || t.length === 5) return `#${[...t.slice(1)].map((c) => c + c).join('')}`;
    return t.length === 7 || t.length === 9 ? t : fail('color', text);
  }
  const f = call(t);
  if (!f) return fail('color', text);
  if (f.name === 'rgb' || f.name === 'rgba') {
    const p = split(f.body.replaceAll('/', ' '), f.body.includes(',') ? ',' : ' ');
    if (p.length < 3) fail('color', text);
    const [r, g, b] = p.slice(0, 3).map(parseFixed) as [number, number, number];
    const a = p[3] === undefined ? 1 : p[3].endsWith('%') ? Number.parseFloat(p[3]) / 100 : parseFixed(p[3]);
    return `#${hex2(r)}${hex2(g)}${hex2(b)}${a === 1 ? '' : hex2(a * 255)}`;
  }
  if (f.name === 'oklch') {
    const [main, alpha] = split(f.body, '/');
    const p = split(main!, ' ').map(parseNum);
    if (p.length !== 3) fail('color', text);
    return { oklch: [p[0]!, p[1]!, p[2]!, alpha === undefined ? 1 : parseFixed(alpha)] };
  }
  const m = /^in srgb,\s*currentcolor ([\d.]+)%,\s*transparent$/.exec(f.body);
  if (f.name === 'color-mix' && m) return { ink: Number(m[1]) / 100 };
  return fail('color', text);
}

function parseStops(parts: string[]): Stop[] {
  const raw: { color: Color; at: Num | null }[] = [];
  for (const part of parts) {
    const [color, ...at] = split(part, ' ');
    const c = parseColor(color!);
    if (!at.length) raw.push({ color: c, at: null });
    for (const a of at) raw.push({ color: c, at: parseNum(a) });
  }
  if (raw.length < 2) fail('gradient stops', parts.join(','));
  raw[0]!.at ??= 0;
  raw.at(-1)!.at ??= { base: 0, pct: 100 };
  const wide = (n: Num): Live => (typeof n === 'number' ? { base: n } : n);
  for (let i = 1; i < raw.length; i++) {
    if (raw[i]!.at !== null) continue;
    let j = i;
    while (raw[j]!.at === null) j++;
    const from = wide(raw[i - 1]!.at!);
    const step = times(mix(wide(raw[j]!.at!), from, -1), 1 / (j - i + 1));
    for (let k = i; k < j; k++) raw[k]!.at = tidy(mix(from, step, k - i + 1));
  }
  return raw as Stop[];
}

const SIDES: Record<string, number> = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 };
const CENTER: [Num, Num] = [
  { base: 0, pct: 50 },
  { base: 0, pct: 50 },
];

function parsePlace(text: string): [PointerNum, PointerNum] {
  const p = split(text, ' ').map((v) => (v === 'center' ? CENTER[0] : parsePointer(v)));
  return [p[0]!, p[1] ?? CENTER[1]];
}

function parsePaint(text: string): Paint {
  if (isColor(text)) return { type: 'solid', color: parseColor(text) };
  const f = call(text);
  const m = f && /^(repeating-)?(linear|radial|conic)-gradient$/.exec(f.name);
  if (!f || !m) return fail('fill', text);
  const repeat = !!m[1];
  const parts = split(f.body, ',');
  const head = split(parts[0]!, ' ')[0]!;
  const own = !isColor(head);
  const lead = own ? parts.shift()! : '';
  const stops = parseStops(parts);
  if (m[2] === 'linear') return { type: 'linear', angle: own ? (SIDES[lead] ?? parseNum(lead)) : 180, stops, repeat };
  const [before = '', place] = lead.split(/\s*\bat\s+/);
  const at = place ? parsePlace(place) : CENTER;
  if (m[2] === 'conic')
    return { type: 'conic', from: before ? parseNum(before.replace(/^from\s+/, '')) : 0, at, stops, repeat };
  const words = split(before, ' ');
  const sizes = words.filter((w) => w !== 'circle' && w !== 'ellipse' && w !== 'farthest-corner').map(parseNum);
  const shape = words.includes('circle') || sizes.length === 1 ? 'circle' : 'ellipse';
  return {
    type: 'radial',
    shape,
    size: sizes.length ? [sizes[0]!, sizes[1] ?? sizes[0]!] : 'farthest-corner',
    at,
    stops,
    repeat,
  };
}

export function parseFill(text: string): FillLayer[] {
  if (text === 'none') return [];
  return split(text, ',').map((layer) => {
    const [front, back] = split(layer, '/');
    const words = split(front!, ' ');
    const at = words.findIndex((w) => isColor(w) || /-gradient\(/.test(w));
    if (at < 0) return fail('fill', layer);
    const [image] = words.splice(at, 1);
    const out: FillLayer = { paint: parsePaint(image!) };
    const tail = back ? split(back, ' ') : [];
    const still = [...words, ...tail].includes('no-repeat');
    const place = words.filter((w) => w !== 'no-repeat').map(parseNum);
    const size = tail.filter((w) => w !== 'no-repeat').map(parseNum);
    if (place.length) out.position = [place[0]!, place[1] ?? CENTER[1]];
    if (size.length) out.size = [size[0]!, size[1] ?? size[0]!];
    if (size.length) out.tiled = !still;
    return out;
  });
}

export function parseDropShadows(text: string): DropShadow[] {
  if (text === 'none') return [];
  return split(text, ' ').map((part) => {
    const f = call(part);
    if (f?.name !== 'drop-shadow') return fail('shadow', part);
    const words = split(f.body, ' ');
    const color = words.find(isColor);
    const n = words.filter((w) => w !== color);
    return {
      dx: parseNum(n[0]!),
      dy: parseNum(n[1]!),
      blur: n[2] ? parseFixed(n[2]) : 0,
      color: color ? parseColor(color) : { ink: 1 },
    };
  });
}

export function parseBoxShadows(text: string): BoxShadow[] {
  if (text === 'none') return [];
  return split(text, ',').map((part) => {
    const words = split(part, ' ');
    const color = words.find(isColor);
    const n = words.filter((w) => w !== color && w !== 'inset');
    return {
      inset: words.includes('inset'),
      dx: parseNum(n[0]!),
      dy: parseNum(n[1]!),
      blur: n[2] ? parseFixed(n[2]) : 0,
      spread: n[3] ? parseFixed(n[3]) : 0,
      color: color ? parseColor(color) : { ink: 1 },
    };
  });
}

export const parseFonts = (text: string): string[] => split(text, ',').map((f) => f.replace(/^["']|["']$/g, ''));
