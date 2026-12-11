import { h, present, round, s, setAttrs, uid } from './dom.ts';
import type { Attrs, Child } from './dom.ts';

export interface CodeBlock {
  element: HTMLElement;
  get(): string;
  set(text: string): void;
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function codeBlock({
  label,
  text = '',
  wrap = false,
}: {
  label: string;
  text?: string;
  wrap?: boolean;
}): CodeBlock {
  const id = uid('code');
  const code = h('code', {}, text);
  const pre = h('pre', { tabindex: 0, role: 'region', 'aria-labelledby': id, 'data-wrap': wrap }, code);
  const status = h('span', { role: 'status', class: 'lab-status' });
  let timer = 0;
  const action = h('button', { type: 'button', class: 'lab-button lab-quiet', 'aria-label': `Copy: ${label}` }, 'Copy');
  action.addEventListener('click', async () => {
    status.textContent = (await copy(code.textContent ?? '')) ? 'Copied' : 'The browser denied clipboard access';
    clearTimeout(timer);
    timer = window.setTimeout(() => (status.textContent = ''), 2000);
  });
  return {
    element: h(
      'div',
      { class: 'lab-code' },
      h('div', { class: 'lab-code-head' }, h('span', { id }, label), status, action),
      pre,
    ),
    get: () => code.textContent ?? '',
    set: (next) => {
      if (code.textContent !== next) code.textContent = next;
    },
  };
}

export interface Facts {
  element: HTMLElement;
  set(values: Record<string, string | number>): void;
  get(name: string): string;
}

export function facts(values: Record<string, string | number> = {}): Facts {
  const element = h('dl', { class: 'lab-facts' });
  const cells = new Map<string, HTMLElement>();
  const set: Facts['set'] = (next) => {
    for (const [name, value] of Object.entries(next)) {
      let cell = cells.get(name);
      if (!cell) {
        cell = h('dd');
        cells.set(name, cell);
        element.append(h('div', {}, h('dt', {}, name), cell));
      }
      if (cell.textContent !== String(value)) cell.textContent = String(value);
    }
  };
  set(values);
  return { element, set, get: (name) => cells.get(name)?.textContent ?? '' };
}

export interface Canvas {
  element: HTMLElement;
  svg: SVGSVGElement;
  view(x: number, y: number, width: number, height: number): void;
  draw(...children: Child[]): void;
  point(event: MouseEvent): { x: number; y: number };
}

export function canvas({
  label,
  width,
  height,
  caption,
}: {
  label: string;
  width: number;
  height: number;
  caption?: string;
}): Canvas {
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, 'aria-label': label, role: 'group' });
  const fit = () => {
    if (svg.clientWidth)
      svg.style.setProperty(
        '--lab-px',
        String(round(Math.max(1 / 3, Math.min(2.4, svg.viewBox.baseVal.width / svg.clientWidth)), 3)),
      );
  };
  new ResizeObserver(fit).observe(svg);
  return {
    element: h('figure', { class: 'lab-canvas' }, svg, caption ? h('figcaption', {}, caption) : null),
    svg,
    view(x, y, w, high) {
      setAttrs(svg, { viewBox: `${x} ${y} ${w} ${high}` });
      fit();
    },
    draw: (...children) => svg.replaceChildren(...present(children)),
    point(event) {
      const matrix = svg.getScreenCTM();
      if (!matrix) return { x: 0, y: 0 };
      const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      return { x: at.x, y: at.y };
    },
  };
}

export interface HandleOptions {
  label: string;
  axis: 'x' | 'y' | 'both';
  step?: number;
  onMove: (x: number, y: number) => void;
}

export interface HandleState {
  now?: number;
  min?: number;
  max?: number;
  text?: string;
}

export interface Handle {
  element: SVGGElement;
  set(x: number, y: number, state?: HandleState): void;
}

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function handle(target: Canvas, { label, axis, step = 4, onMove }: HandleOptions): Handle {
  let at = { x: 0, y: 0 };
  let grab: { x: number; y: number } | null = null;
  const element = s(
    'g',
    {
      class: 'lab-handle',
      role: 'slider',
      tabindex: 0,
      'aria-label': label,
      'aria-valuenow': 0,
      'aria-orientation': axis === 'y' ? 'vertical' : 'horizontal',
      'data-axis': axis,
    },
    s('circle', { r: 22, class: 'lab-handle-hit' }),
    s('circle', { r: 7, class: 'lab-handle-dot' }),
  );
  element.addEventListener('pointerdown', (event) => {
    const p = target.point(event);
    grab = { x: p.x - at.x, y: p.y - at.y };
    element.setPointerCapture(event.pointerId);
    event.preventDefault();
    element.focus();
  });
  element.addEventListener('pointermove', (event) => {
    if (!grab) return;
    const p = target.point(event);
    onMove(axis === 'y' ? at.x : p.x - grab.x, axis === 'x' ? at.y : p.y - grab.y);
  });
  const end = () => {
    grab = null;
  };
  element.addEventListener('pointerup', end);
  element.addEventListener('pointercancel', end);
  element.addEventListener('keydown', (event) => {
    const arrow = ARROWS[event.key];
    if (!arrow || (axis === 'x' && !arrow[0]) || (axis === 'y' && !arrow[1])) return;
    event.preventDefault();
    onMove(at.x + arrow[0] * step, at.y + arrow[1] * step);
  });
  return {
    element,
    set(x, y, { now = axis === 'y' ? y : x, min, max, text } = {}) {
      at = { x, y };
      const attrs: Attrs = { transform: `translate(${x} ${y})`, 'aria-valuenow': Math.round(now) };
      if (min !== undefined) attrs['aria-valuemin'] = Math.round(min);
      if (max !== undefined) attrs['aria-valuemax'] = Math.round(max);
      if (text !== undefined) attrs['aria-valuetext'] = text;
      setAttrs(element, attrs);
    },
  };
}
