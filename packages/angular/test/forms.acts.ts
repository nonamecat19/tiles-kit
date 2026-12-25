import type { Page } from 'playwright-core';

const FILE = { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') };
export const START: Record<string, unknown> = {
  name: 'Ann',
  secret: 'abc',
  note: 'hello',
  room: 'kitchen',
  volume: 30,
  guests: 2,
  seats: 3,
  pay: [20, 80],
  skills: ['Angular'],
  query: 'tiles',
  stars: 3,
  photos: [],
  terms: false,
  snap: true,
  seam: 'thin',
};
export const KEYS = Object.keys(START);

export const field = (page: Page, label: string) =>
  page.locator('[data-tk="field"]').filter({ has: page.locator('label', { hasText: new RegExp(`^${label}$`) }) });

export const ACTS: Record<string, [act: (page: Page) => Promise<unknown>, value: unknown]> = {
  name: [(page) => page.getByLabel('Name').fill('Bob'), 'Bob'],
  secret: [(page) => page.getByLabel('Secret').fill('xyz'), 'xyz'],
  note: [(page) => page.getByLabel('Note').fill('longer than ten'), 'longer than ten'],
  room: [(page) => page.getByLabel('Room').selectOption('hall'), 'hall'],
  volume: [(page) => page.getByLabel('Volume').press('End'), 100],
  guests: [(page) => field(page, 'Guests').getByLabel('Increase').click(), 3],
  seats: [(page) => field(page, 'Seats').getByLabel('Increase').click(), 4],
  pay: [(page) => page.getByLabel('From').press('ArrowRight'), [21, 80]],
  skills: [
    async (page) => {
      await page.getByRole('textbox', { name: 'Skills' }).fill('Go');
      await page.getByRole('textbox', { name: 'Skills' }).press('Enter');
    },
    ['Angular', 'Go'],
  ],
  query: [(page) => page.getByLabel('Clear').click(), ''],
  stars: [(page) => page.getByLabel('5 of 5').click(), 5],
  photos: [(page) => page.getByLabel('Photos').setInputFiles([FILE]), ['file a.txt']],
  terms: [(page) => page.getByLabel('Terms').click(), true],
  snap: [(page) => page.getByLabel('Snap').click(), false],
  seam: [(page) => page.getByLabel('Wide').click(), 'wide'],
};

export const shown = (page: Page) =>
  page.evaluate(`(() => {
    const at = (label) => [...document.querySelectorAll('[data-tk="field"]')].find((f) => f.querySelector('label').textContent.trim() === label);
    const input = (label) => at(label).querySelector('input,textarea,select');
    return {
      name: input('Name').value,
      secret: input('Secret').value,
      note: input('Note').value,
      room: input('Room').value,
      volume: input('Volume').valueAsNumber,
      guests: input('Guests').value === '' ? null : input('Guests').valueAsNumber,
      seats: input('Seats').value === '' ? null : input('Seats').valueAsNumber,
      pay: [...at('Pay').querySelectorAll('input')].map((one) => one.valueAsNumber),
      skills: [...at('Skills').querySelectorAll('li > span')].map((one) => one.textContent),
      query: input('Find').value,
      stars: Number(at('Taste').querySelector('input:checked')?.value ?? 0),
      photos: [...input('Photos').files].map((one) => 'file ' + one.name),
      terms: document.querySelector('[data-tk="checkbox"]').checked,
      snap: document.querySelector('[data-tk="switch"]').checked,
      seam: document.querySelector('[data-tk="radio"]:checked')?.value ?? null,
    };
  })()`);
