import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const [room, order] = [unique('room'), unique('order')];
  return `<div style="display:grid;gap:18px">
  <div data-tk="field"><label for="${room}">Room</label><select data-tk="select" id="${room}"><option value="">Choose a room</option><option selected>Kitchen</option><option>Hall</option><option>Garden</option></select></div>
  <div data-tk="field"><label for="${order}">Order</label><select data-tk="select" data-tone="b" id="${order}"><option>Newest first</option><option>Oldest first</option><option>By name</option></select></div>
</div>`;
};

export const start =
  (_root: HTMLElement): (() => void) =>
  () =>
    undefined;
