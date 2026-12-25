import type { Page } from 'playwright-core';

type Kind = 'touchstart' | 'touchmove' | 'touchend';
export type Point = readonly [x: number, y: number];

const CDP = { touchstart: 'touchStart', touchmove: 'touchMove', touchend: 'touchEnd' } as const;

export async function fingerOf(page: Page) {
  const isChromium = page.context().browser()!.browserType().name() === 'chromium';
  const cdp = isChromium ? await page.context().newCDPSession(page) : null;
  let last: Point = [0, 0];
  const send = async (type: Kind, [x, y]: Point) => {
    if (cdp) {
      const touchPoints = type === 'touchend' ? [] : [{ x, y }];
      await cdp.send('Input.dispatchTouchEvent', { type: CDP[type], touchPoints });
      return;
    }
    await page.evaluate(
      ([kind, clientX, clientY]) => {
        const all = globalThis as unknown as { held?: EventTarget };
        if (kind === 'touchstart') all.held = document.elementFromPoint(clientX, clientY)!;
        const target = all.held!;
        const init = { identifier: 1, target, clientX, clientY, pageX: clientX + scrollX, pageY: clientY + scrollY };
        const point = new Touch(init);
        const touches = kind === 'touchend' ? [] : [point];
        const event = { touches, targetTouches: touches, changedTouches: [point], bubbles: true, cancelable: true };
        target.dispatchEvent(new TouchEvent(kind, event));
      },
      [type, x, y] as const,
    );
  };
  return {
    down: (at: Point) => send('touchstart', (last = at)),
    move: (at: Point) => send('touchmove', (last = at)),
    up: () => send('touchend', last),
  };
}
