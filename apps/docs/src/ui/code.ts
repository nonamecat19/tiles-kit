import { h, uid } from './dom.ts';

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { class: 'doc-hidden' });
    area.value = text;
    document.body.append(area);
    const active = document.activeElement;
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    if (active instanceof HTMLElement) active.focus();
    return done;
  }
}

export function copyButton(read: () => string, label = 'Copy'): HTMLButtonElement {
  const button = h('button', { type: 'button', class: 'doc-btn', 'aria-live': 'polite' }, label);
  button.addEventListener('click', async () => {
    button.textContent = (await copy(read())) ? 'Copied' : 'Failed';
    setTimeout(() => (button.textContent = label), 1500);
  });
  return button;
}

export interface CodeBlock {
  element: HTMLElement;
  get(): string;
  set(text: string): void;
}

function copyWithStatus(label: string, read: () => string): { button: HTMLButtonElement; status: HTMLElement } {
  const status = h('span', { role: 'status', class: 'lab-status' });
  const button = h('button', { type: 'button', class: 'lab-button lab-quiet', 'aria-label': `Copy: ${label}` }, 'Copy');
  let timer = 0;
  button.addEventListener('click', async () => {
    status.textContent = (await copy(read())) ? 'Copied' : 'The browser denied clipboard access';
    clearTimeout(timer);
    timer = window.setTimeout(() => (status.textContent = ''), 2000);
  });
  return { button, status };
}

export function codeBlock({
  label,
  text = '',
  wrap = false,
  look = 'lab',
}: {
  label: string;
  text?: string;
  wrap?: boolean;
  look?: 'doc' | 'lab';
}): CodeBlock {
  const code = h('code', {}, text);
  const read = () => code.textContent ?? '';
  const pre = h('pre', { tabindex: 0, role: 'region', 'data-wrap': wrap }, code);
  let element: HTMLElement;
  if (look === 'doc') {
    pre.setAttribute('aria-label', label);
    element = h('div', { class: 'doc-code' }, pre, copyButton(read));
  } else {
    const id = uid('code');
    pre.setAttribute('aria-labelledby', id);
    const { button, status } = copyWithStatus(label, read);
    element = h(
      'div',
      { class: 'lab-code' },
      h('div', { class: 'lab-code-head' }, h('span', { id }, label), status, button),
      pre,
    );
  }
  return {
    element,
    get: read,
    set(next) {
      if (code.textContent !== next) code.textContent = next;
    },
  };
}

export const code = (text: string, label = 'Code'): HTMLElement => codeBlock({ label, text, look: 'doc' }).element;
