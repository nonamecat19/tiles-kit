import { expect, within } from 'storybook/test';

export function setRange(root: HTMLElement, name: string, value: number): void {
  const input = within(root).getByRole<HTMLInputElement>('slider', { name });
  input.value = String(value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export function setText(root: HTMLElement, name: string, value: string): void {
  const input = within(root).getByRole<HTMLInputElement>('textbox', { name });
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export const fact = (root: HTMLElement, name: string): string =>
  [...root.querySelectorAll('dt')].find((dt) => dt.textContent === name)?.nextElementSibling?.textContent ?? '';

export async function runsClean({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const result = canvasElement.querySelector<HTMLElement>('.lab-result');
  within(canvasElement).getByRole('button', { name: 'Run' }).click();
  await expect(result).toHaveAttribute('data-state', 'ok');
  await expect(result?.textContent).not.toBe('');
}
