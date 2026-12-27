import { createModel, plan, resolveSettings } from '@tiles-kit/native';
import type { Plan, TileSpec } from '@tiles-kit/native';
import { createMotion, retarget } from '@tiles-kit/native/worklet';

const settings = resolveSettings({ gap: 8 });
export const made: Plan = plan({ specs: [{ id: 'a' }], width: 800, settings, model: createModel() });
retarget(createMotion(), made, settings);

// @ts-expect-error
export const spec: TileSpec = { id: 5 };
// @ts-expect-error
resolveSettings({ gpa: 8 });
// @ts-expect-error
retarget(createMotion(), 'plan', settings);
