import { h, p } from '../../ui/index.ts';
import { paste } from '../paste.ts';
import type { Session } from '../session.ts';

export function pastePanel(session: Session): HTMLElement[] {
  const area = h('textarea', {
    class: 'doc-input',
    'aria-label': 'CSS variables',
    spellcheck: 'false',
    placeholder: '--tk-gap: 14px;\n--tk-ground: #e8ecea;',
  });
  const take = h('button', { type: 'button', class: 'doc-btn' }, 'Apply');
  const pasted = h('p', { class: 'maker-message', role: 'status' });
  take.addEventListener('click', () => {
    const result = paste(session.now, area.value);
    session.put(result.state);
    pasted.textContent = `Variables read: ${result.taken}.${result.skipped.length ? ` Skipped: ${result.skipped.join(', ')}.` : ''}`;
  });
  return [
    p(
      'Paste variables or whole rules. Selectors with `data-mode`, `data-tone` and `data-slot` go to the matching layer.',
    ),
    area,
    h('div', {}, take),
    pasted,
  ];
}
