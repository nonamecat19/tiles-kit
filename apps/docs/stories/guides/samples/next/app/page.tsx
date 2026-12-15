import { Board } from './Board';
import type { Item } from './Board';

export default function Page() {
  const tiles: Item[] = [
    { id: 'clock', size: { w: 3, h: 2 }, text: '14:05' },
    { id: 'mail', size: { w: 2, h: 1 }, text: '7 messages' },
    { id: 'map', size: { w: 1, h: 1 }, text: 'Map' },
    { id: 'tasks', size: { w: 2, h: 1 }, text: '4 tasks' },
  ];
  return (
    <main>
      <h1>Dashboard</h1>
      <Board tiles={tiles} />
    </main>
  );
}
