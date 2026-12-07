import { bars } from '@tiles-kit/components';

export const WEEK = [
  { label: 'Mon', value: 6200 },
  { label: 'Tue', value: 8100 },
  { label: 'Wed', value: 4300 },
  { label: 'Thu', value: 9804 },
  { label: 'Fri', value: 7200 },
  { label: 'Sat', value: 3100 },
  { label: 'Sun', value: 6900 },
];

export const sample = (): string => `<figure data-tk="bars" data-scale="s">
  <figcaption>Steps this week</figcaption>
  <ul role="list" data-part="plot" style="--tk-n:7">
${WEEK.map(({ label, value }, i) => `    <li data-part="bar" data-value="${value}"${i === 6 ? ' data-hot' : ''} style="--tk-to:${(value / 9804).toFixed(3)}"><span data-part="label">${label}</span> <span data-part="value">${value.toLocaleString('en')}</span></li>`).join('\n')}
  </ul>
</figure>`;

export function start(root: HTMLElement): () => void {
  const all = [...root.querySelectorAll<HTMLElement>('[data-tk="bars"]')].map((el) => bars(el, { highlight: 'last' }));
  return () => all.forEach((one) => one.destroy());
}
