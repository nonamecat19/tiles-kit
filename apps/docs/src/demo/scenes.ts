let count = 0;

export const uid = (): string => `kd${++count}`;

const LINE = 'stroke="#FFD9BD" stroke-width="1.5"';
const VIEW = 'viewBox="0 0 1290 904" preserveAspectRatio="none"';

const GRADIENTS: readonly [string, string][] = [
  ['#1D6F76', '#0A2A30'],
  ['#2A7C78', '#1B3E3C'],
  ['#A9553A', '#4A1E18'],
  ['#8C2F3E', '#2E1026'],
];

export function windowsScene(id: string): string {
  const defs = GRADIENTS.map(
    ([from, to], i) =>
      `<linearGradient id="${id}-w${i + 1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`,
  ).join('');
  const fill = (n: number) => `fill="url(#${id}-w${n})"`;
  const shape = (d: string, n: number, opacity: string) =>
    `<path d="${d}" ${fill(n)} ${LINE} stroke-opacity="${opacity}"/>`;
  return `<div data-scene="windows" aria-hidden="true">
<div data-depth style="--d:-26;inset:-70px"><svg ${VIEW}><defs>${defs}</defs><rect width="1290" height="904" ${fill(1)}/>${shape('M0 170C200 70 380 250 640 180s420-120 650-40v764H0Z', 2, '.4')}</svg></div>
<div data-depth style="--d:-54;inset:-70px"><svg ${VIEW}>${shape('M0 330C220 220 420 410 680 330s400-140 610-50v624H0Z', 3, '.5')}${shape('M0 470c240-90 470 80 720 0s380-100 570-20v454H0Z', 3, '.5')}</svg></div>
<div data-depth style="--d:-96"><svg ${VIEW}>${shape('M0 620c260-110 480 70 740-10s380-90 550 0v294H0Z', 4, '.5')}${shape('M0 760c300-90 520 50 800-20s360-50 490 10v154H0Z', 4, '.5')}</svg></div>
</div>`;
}

export const backScene = (): string =>
  `<div data-scene="back" aria-hidden="true"><div data-depth style="--d:-16;inset:-60px"><svg viewBox="0 0 1280 892" preserveAspectRatio="none"><rect width="1280" height="892" fill="#0F4148"/><path d="M0 180C260 60 520 300 800 190s360-80 480-20v722H0Z" fill="#1E6062"/><path d="M0 420c240-120 460 90 720 10s400-120 560-40v502H0Z" fill="#964A32"/><path d="M0 660c260-90 500 60 760-20s380-60 520 0v252H0Z" fill="#6B2440"/></svg></div></div>`;
