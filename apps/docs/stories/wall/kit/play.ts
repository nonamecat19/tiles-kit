import { cells, parseCuts, wall } from '@tiles-kit/core';
import type { Wall, WallInfo } from '@tiles-kit/core';
import { expect, waitFor } from 'storybook/test';

const frame = () => new Promise<number>((done) => requestAnimationFrame(done));

export async function ready(canvas: HTMLElement, at = 0): Promise<{ el: HTMLElement; api: Wall }> {
  await waitFor(() => expect(canvas.querySelectorAll('[data-wall][data-ready]').length).toBeGreaterThan(at));
  const el = canvas.querySelectorAll<HTMLElement>('[data-wall][data-ready]')[at]!;
  return { el, api: wall(el) };
}

export const tiles = (el: HTMLElement): HTMLElement[] => [...el.querySelectorAll<HTMLElement>(':scope > [data-tile]')];
export const domOrder = (el: HTMLElement): string[] => tiles(el).map((node) => node.dataset['tile']!);
export const tileOf = (el: HTMLElement, id: string): HTMLElement =>
  el.querySelector<HTMLElement>(`:scope > [data-tile="${id}"]`)!;

export async function settled(el: HTMLElement): Promise<void> {
  let last = '';
  for (let same = 0, count = 0; same < 5 && count < 600; count++) {
    await frame();
    const now = tiles(el)
      .map((node) => node.style.cssText)
      .join();
    same = now === last ? same + 1 : 0;
    last = now;
  }
}

export async function drag(el: HTMLElement, from: HTMLElement, x: number, y: number): Promise<void> {
  el.setPointerCapture = () => undefined;
  const at = from.getBoundingClientRect();
  const x0 = at.left + at.width / 2;
  const y0 = at.top + at.height / 2;
  const fire = (type: string, clientX: number, clientY: number) =>
    from.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: 7,
        pointerType: 'mouse',
        isPrimary: true,
        clientX,
        clientY,
      }),
    );
  fire('pointerdown', x0, y0);
  for (let i = 1; i <= 8; i++) {
    fire('pointermove', x0 + ((x - x0) * i) / 8, y0 + ((y - y0) * i) / 8);
    await frame();
  }
  fire('pointerup', x, y);
}

export function overlaps(el: HTMLElement, info: WallInfo): string[] {
  const owners = new Map<string, string>();
  const found: string[] = [];
  for (const [id, item] of Object.entries(info.items)) {
    const cut = item.host === null ? parseCuts(tileOf(el, id).dataset['cut']) : {};
    for (const [x, y] of cells({ w: item.w, h: item.h, cut })) {
      const key = `${item.x + x}:${item.y + y}`;
      const other = owners.get(key);
      if (other) found.push(`${other}/${id} ${key}`);
      owners.set(key, id);
    }
  }
  return found;
}
