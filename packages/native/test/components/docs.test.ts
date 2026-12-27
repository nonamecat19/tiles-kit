import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { BROWSERS, useStage } from './harness';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the guide shows the example that is tested here', () => {
  const guide = read('../../../../apps/docs/stories/guides/native-components.mdx');
  expect(guide).toContain(`\`\`\`tsx\n${read('./docs.example.tsx').replaceAll('@tiles-kit/', 'tiles-kit/')}\`\`\``);
});

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './docs.scene.tsx');

  test('the example works', async () => {
    const { page, problems } = await stage.open('app', { bare: true });
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete the budget?' });
    await dialog.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('group', { name: 'Budget deleted' }).waitFor();
    expect(await page.getByRole('dialog').count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
