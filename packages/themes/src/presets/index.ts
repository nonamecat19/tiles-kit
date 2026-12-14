import { masonry } from './masonry';
import { pearl } from './pearl';
import { noon } from './noon';
import { device } from './device';
import { porcelain } from './porcelain';
import { silicone } from './silicone';
import { tickets } from './tickets';
import { remote } from './remote';
import { paper } from './paper';
import { keys } from './keys';
import { silence } from './silence';
import { flaps } from './flaps';
import { tone } from './tone';

export { masonry, pearl, noon, device, porcelain, silicone, tickets, remote, paper, keys, silence, flaps, tone };

export const presets = {
  masonry,
  pearl,
  noon,
  device,
  porcelain,
  silicone,
  tickets,
  remote,
  paper,
  keys,
  silence,
  flaps,
  tone,
} as const;
export type ThemeName = keyof typeof presets;

export const isThemeName = (name: string): name is ThemeName => Object.hasOwn(presets, name);
