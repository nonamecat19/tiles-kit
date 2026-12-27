import { createTabsControl, createWallControl } from '@tiles-kit/binding';
import type { WallApi } from '@tiles-kit/binding';

const control = createWallControl(
  () => ({ settings: { gap: 1 }, order: ['a'] }),
  () => {},
);
export const api: WallApi | null = control.api;
createTabsControl('t', () => ({ items: [{ id: 'a' }, { id: 'b' }], selected: 'a' }));

// @ts-expect-error
createWallControl(() => ({ order: ['a'] }));
// @ts-expect-error
createTabsControl('t', () => ({ items: [{ id: 5 }] }));
