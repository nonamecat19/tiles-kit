import { scene, wall } from '@tiles-kit/core';
import type { Mode, Tone } from '@tiles-kit/themes';
import './demo.css';
import { AA, contrast, groundColors, show, toRgba } from './contrast';
import type { Range } from './contrast';
import { h } from './doc';
import { track } from './lifecycle';

export const TONES: readonly Tone[] = ['a', 'b', 'c', 'd'];

export interface Reading {
  mode: Mode;
  tone: Tone;
  guest: boolean;
  part: 'ink' | 'mu' | 'num';
  range: Range;
}

export const PARTS: Record<Reading['part'], string> = { ink: 'text', mu: 'muted text', num: 'numbers' };

const tile = (tone: Tone, guest: boolean, attributes: Record<string, string>) =>
  h(
    'div',
    {
      'data-tile': guest ? `${tone}-guest` : tone,
      'data-label': `Tone ${tone}${guest ? ', guest' : ''}`,
      'data-tone': tone,
      ...attributes,
    },
    h(
      'div',
      { 'data-in': true, class: guest ? 'c' : undefined },
      h('span', { class: 'n tone-name' }, tone),
      h('span', {}, h('span', { 'data-read': 'ink' }), h('br'), h('span', { class: 'mu', 'data-read': 'mu' })),
    ),
  );

export function readTile(el: Element, mode: Mode, page: string): Reading[] {
  const tone = el.getAttribute('data-tone') as Tone;
  const guest = el.hasAttribute('data-slot');
  const grounds = groundColors(getComputedStyle(el, '::before'), toRgba(page));
  const parts: [Reading['part'], string][] = [
    ['ink', getComputedStyle(el).color],
    ['mu', getComputedStyle(el.querySelector('.mu')!).color],
    ['num', getComputedStyle(el.querySelector('.n')!).color],
  ];
  return parts.map(([part, color]) => ({ mode, tone, guest, part, range: contrast(color, grounds) }));
}

export const text = ({ min, max }: Range): string =>
  show(min) === show(max) ? show(min) : `${show(min)}–${show(max)}`;
export const verdict = (r: Range): string => (passes(r) ? '' : r.max >= AA ? 'too low in places' : 'too low');
export const passes = (r: Range): boolean => r.min >= AA;

export interface ToneWall {
  element: HTMLElement;
  read(): Reading[];
}

export function toneWall(theme: string, mode: Mode, onRead?: (readings: Reading[]) => void): ToneWall {
  const root = h('div', { class: 'kd tones', 'data-theme': theme, 'data-mode': mode, 'data-frame': 'small' });
  const board = h('div', { 'data-wall': true });
  for (const tone of TONES) {
    board.append(tile(tone, false, { 'data-size': '3x2 4:4x2', 'data-size-plain': '2x2', 'data-cut': 'br:1x1' }));
    board.append(tile(tone, true, { 'data-size': '1x1', 'data-size-plain': '1x2 4:2x2', 'data-slot': tone }));
  }
  root.append(board);
  const engine = wall(board);
  const parallax = scene(root);
  const read = () => {
    const page = getComputedStyle(root).backgroundColor;
    const all = [...board.querySelectorAll('[data-tile]')].flatMap((el) => {
      const readings = readTile(el, root.dataset['mode'] as Mode, page);
      for (const r of readings) {
        const out = el.querySelector(`[data-read="${r.part}"]`);
        if (out) out.textContent = `${r.guest ? '' : r.part === 'ink' ? 'text ' : 'muted '}${text(r.range)}`;
      }
      return readings;
    });
    onRead?.(all);
    return all;
  };
  const later = () => setTimeout(read, 450);
  const observer = new MutationObserver(later);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
  board.addEventListener('tk-layout', () => read(), { once: true });
  requestAnimationFrame(() => root.isConnected && read());
  track(root, () => {
    observer.disconnect();
    parallax.destroy();
    engine.destroy();
  });
  return { element: root, read };
}
