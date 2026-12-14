const LIMIT = 40;
const PAINT = [
  'background-color',
  'background-image',
  'background-position',
  'background-size',
  'background-repeat',
  'background-origin',
  'background-clip',
  'box-shadow',
];
const EDGE = [
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'mask-image',
  'mask-clip',
  'mask-origin',
  'mask-composite',
  'mask-mode',
  'mask-position',
  'mask-size',
  'mask-repeat',
  'opacity',
  'clip-path',
];

const put = (el: HTMLElement | SVGElement, styles: Record<string, string>) => {
  for (const name in styles) el.style.setProperty(name, styles[name]!);
};
const copy = (from: CSSStyleDeclaration, to: HTMLElement | SVGElement, names: Iterable<string>) => {
  for (const name of names) to.style.setProperty(name, from.getPropertyValue(name));
};
const sheet = (doc: Document) => {
  const el = doc.createElement('div');
  put(el, {
    position: 'absolute',
    inset: '0',
    'box-sizing': 'border-box',
    'border-radius': 'inherit',
    'corner-shape': 'inherit',
  });
  return el;
};

function surface(source: Element, pseudos: string[]): HTMLElement {
  const out = sheet(source.ownerDocument);
  const css = getComputedStyle(source);
  copy(css, out, PAINT);
  put(out, { color: css.color });
  for (const pseudo of pseudos) {
    const layer = getComputedStyle(source, pseudo);
    const covers =
      /^["']{2}$/.test(layer.content) &&
      layer.position === 'absolute' &&
      layer.display !== 'none' &&
      ['top', 'right', 'bottom', 'left'].every((side) => parseFloat(layer.getPropertyValue(side)) === 0);
    if (!covers) continue;
    const part = sheet(source.ownerDocument);
    copy(layer, part, [...PAINT, ...EDGE]);
    out.append(part);
  }
  return out;
}

function text(source: Element): HTMLElement[] {
  const nodes = source.querySelectorAll('*');
  if (nodes.length > LIMIT) return [];
  const doc = source.ownerDocument;
  const out = doc.createElement('div');
  const box = source.getBoundingClientRect();
  copy(getComputedStyle(source), out, getComputedStyle(source));
  for (const child of source.childNodes) out.append(child.cloneNode(true));
  out.querySelectorAll<HTMLElement | SVGElement>('*').forEach((node, i) => {
    const css = getComputedStyle(nodes[i]!);
    copy(css, node, css);
    node.removeAttribute('id');
    put(node, { animation: 'none', transition: 'none' });
  });
  put(out, {
    animation: 'none',
    transition: 'none',
    background: 'none',
    'box-shadow': 'none',
    filter: 'none',
    outline: 'none',
    opacity: '1',
    transform: 'none',
    translate: 'none',
    scale: 'var(--_label)',
    rotate: 'none',
    'view-transition-name': 'none',
    'anchor-name': 'none',
    'box-sizing': 'border-box',
    position: 'absolute',
    margin: '0',
    inset: '50% auto auto 50%',
    width: `${box.width}px`,
    height: `${box.height}px`,
    'min-width': '0',
    'min-height': '0',
    'max-width': 'none',
    'max-height': 'none',
  });
  put(out, { 'margin-left': `${-box.width / 2}px`, 'margin-top': `${-box.height / 2}px` });
  return [out];
}

export function ghost(box: Element, source: Element | null): HTMLElement {
  const out = box.ownerDocument.createElement('div');
  out.setAttribute('data-part', 'ghost');
  out.setAttribute('aria-hidden', 'true');
  out.inert = true;
  put(out, {
    position: 'absolute',
    inset: '0',
    'z-index': '0',
    'border-radius': 'inherit',
    'corner-shape': 'inherit',
    'pointer-events': 'none',
  });
  const root = out.attachShadow({ mode: 'open' });
  if (source) {
    const look = surface(source, ['::before', '::after']);
    look.style.opacity = getComputedStyle(source).opacity;
    look.append(...text(source));
    root.append(look);
  }
  const skin = surface(box, ['::before']);
  skin.style.opacity = 'var(--_skin)';
  root.append(skin);
  return out;
}
