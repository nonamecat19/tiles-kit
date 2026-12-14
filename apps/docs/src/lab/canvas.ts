import { h, present, round, s, setAttrs } from '../ui/index.ts';
import type { Attrs, Child } from '../ui/index.ts';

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
