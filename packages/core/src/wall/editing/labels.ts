export interface Labels {
  tile: string;
  hint: string;
  moved: (name: string, position: number, total: number) => string;
  resized: (name: string, w: number, h: number) => string;
  opened: (name: string) => string;
  closed: (name: string) => string;
}

export const LABELS: Labels = {
  tile: 'tile',
  hint: 'Arrow keys move the tile. Shift with arrow keys resizes it.',
  moved: (name, position, total) => `${name}: position ${position} of ${total}`,
  resized: (name, w, h) => `${name}: ${w} by ${h} cells`,
  opened: (name) => `${name}: expanded`,
  closed: (name) => `${name}: collapsed`,
};
