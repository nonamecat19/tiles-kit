import { Board } from './Board';

export default function Page() {
  const tiles = [
    { id: 'clock', size: '3x2', text: '14:05' },
    { id: 'mail', size: '2x1', text: '7 messages' },
    { id: 'map', size: '1x1', text: 'Map' },
    { id: 'tasks', size: '2x1', text: '4 tasks' },
  ];
  return (
    <main>
      <h1>Dashboard</h1>
      <Board tiles={tiles} />
    </main>
  );
}
