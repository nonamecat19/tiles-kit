import { donutView, mount } from '@tiles-kit/components';

export const SPENDING = [
  { label: 'Rent', value: 1200 },
  { label: 'Food', value: 640 },
  { label: 'Transport', value: 310 },
  { label: 'Savings', value: 280 },
  { label: 'Health', value: 160 },
  { label: 'Fun', value: 120 },
];

export const sample = (): string => {
  const { rows } = donutView({ data: SPENDING, locale: 'en' });
  return `<figure data-tk="donut">
  <figcaption>Spending in May</figcaption>
  <div data-part="plot">
    <div data-part="disc">
${rows.map(({ slot, fill, edge }) => `      <span data-part="arc" data-slot="${slot}" style="--tk-fill:${fill};--tk-edge:${edge}"></span>`).join('\n')}
      <div data-part="center"><span data-part="value" style="--tk-n:5">2,710</span> <span data-part="label">dollars</span></div>
    </div>
    <ul role="list" data-part="legend">
${rows.map(({ slot, label, text, percent }, i) => `      <li data-part="item" data-value="${SPENDING[i]!.value}"><span data-part="swatch" data-slot="${slot}"></span><span data-part="label">${label}</span> <span data-part="value">${text}</span> <span data-part="share">${percent}</span></li>`).join('\n')}
    </ul>
  </div>
</figure>`;
};

export function start(root: HTMLElement): () => void {
  const page = mount(root);
  return () => page.destroy();
}
