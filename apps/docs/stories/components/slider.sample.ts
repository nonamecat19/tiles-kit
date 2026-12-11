import { slider } from '@tiles-kit/components';
import { unique } from './markup.ts';

export const sample = (): string => {
  const [volume, light] = [unique('volume'), unique('light')];
  return `<div style="display:grid;gap:18px">
  <div data-tk="field"><label for="${volume}">Volume</label><output data-part="value" for="${volume}">64 %</output><input data-tk="slider" id="${volume}" type="range" value="64"></div>
  <div data-tk="field"><label for="${light}">Light</label><output data-part="value" for="${light}">2</output><input data-tk="slider" id="${light}" type="range" min="0" max="4" value="2" list="${light}-marks"><datalist id="${light}-marks"><option value="0">Off</option><option value="1"></option><option value="2">Half</option><option value="3"></option><option value="4">Full</option></datalist></div>
</div>`;
};

export const start = (root: HTMLElement): (() => void) => {
  const all = [...root.querySelectorAll<HTMLInputElement>('[data-tk="slider"]')].map((el, i) =>
    slider(el, i ? {} : { format: (v) => `${v} %` }),
  );
  return () => all.forEach((s) => s.destroy());
};
