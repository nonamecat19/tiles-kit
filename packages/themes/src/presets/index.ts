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
import type { Preset } from '../types';

export { masonry, pearl, noon, device, porcelain, silicone, tickets, remote, paper, keys, silence, flaps, tone };

export const presets: Readonly<Record<string, Preset>> = {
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
};
