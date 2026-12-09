import type { TileSpec } from '@tiles-kit/core/pure';

export interface Spec extends TileSpec {
  size: string;
  tone: string;
  big?: string;
  label?: string;
}

export const demo: Spec[] = [
  { id: 'clock', size: '6x3 4:4x3', cut: 'br:2x1', tone: 'a', big: '14:05', label: 'середа, Київ' },
  { id: 'date', size: '2x1', slot: 'clock', tone: 'b', label: '23 грудня' },
  { id: 'mail', size: '2x3', cut: 'br:1x1', tone: 'b', big: '7', label: 'нових листів' },
  { id: 'new', size: '1x1', slot: 'mail', tone: 'a', label: '+' },
  { id: 'sky', size: '4x3 6:4x2', tone: 'c', big: '−3°', label: 'легкий сніг' },
  { id: 'music', size: '5x2 8:4x2', cut: 'br:1x1', tone: 'd', label: 'Нічний потяг' },
  { id: 'play', size: '1x1', slot: 'music', tone: 'a', label: '▶' },
  { id: 'cpu', size: '3x2 8:2x2', tone: 'c', big: '38%', label: 'сервер' },
  { id: 'tasks', size: '4x3', cut: 'br:1x1', tone: 'd', label: '4 завдання' },
  { id: 'add', size: '1x1', slot: 'tasks', tone: 'c', label: '+' },
  { id: 'theme', size: '3x2 4:4x2', tone: 'b', label: 'Мурування' },
  { id: 'build', size: '5x3 8:4x3', tone: 'a', big: '2:14', label: 'середня збірка' },
  { id: 'vol', size: '4x2', tone: 'c', big: '64', label: 'гучність' },
  { id: 'edit', size: '3x1 4:4x1', tone: 'c', label: 'Змінити стіну' },
];

export const many = (n: number): Spec[] =>
  Array.from({ length: n }, (_, i) => {
    const base = demo[i % demo.length]!;
    const lap = Math.floor(i / demo.length);
    return { ...base, id: `${base.id}${lap}`, ...(base.slot ? { slot: `${base.slot}${lap}` } : {}) };
  });
