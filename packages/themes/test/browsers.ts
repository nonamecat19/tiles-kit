import { chromium, firefox, webkit } from 'playwright-core';
import type { Browser } from 'playwright-core';

const TYPES = { chromium, firefox, webkit };
export const BROWSERS = (process.env['TILES_KIT_BROWSERS'] ?? 'chromium,firefox').split(',') as (keyof typeof TYPES)[];
export const launch = (name: keyof typeof TYPES): Promise<Browser> => TYPES[name].launch();
