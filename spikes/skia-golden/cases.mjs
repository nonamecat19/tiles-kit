import {
  B,
  K,
  T,
  clipped,
  color,
  conic,
  cssMatrix,
  dropShadow,
  evenOdd,
  filters,
  layer,
  linear,
  paint,
  pattern,
  radial,
  record,
  shape,
  svgPath,
} from './skia.mjs';

const X = 40;
const Y = 40;
const tile = { w: 240, h: 200, cut: [120, 90] };
const { w, h } = tile;
const s = shape(tile);
const P = svgPath(s.path);
const RECT = K.XYWHRect(0, 0, w, h);

const box = (
  body,
  { ring = '', rim = '', filter = '', behind = '', path = s.path, x = X, y = Y, bw = w, bh = h } = {},
) =>
  `<div style="position:absolute;left:0;top:0;width:${bw}px;height:${bh}px;transform:translate3d(${x}px,${y}px,0);isolation:isolate;filter:${filter || 'none'}">` +
  `<div style="position:absolute;inset:0;clip-path:path('${path}');background:${body};${behind ? `backdrop-filter:${behind}` : ''}"></div>` +
  (ring ? `<div style="position:absolute;inset:0;clip-path:path(evenodd,'${ring}');background:${rim}"></div>` : '') +
  '</div>';

const at = (draw) => (c) => {
  c.save();
  c.translate(X, Y);
  draw(c);
  c.restore();
};
const fills = (...shaders) => ({
  'clipPath + drawRect': at((c) => clipped(c, P, () => shaders.forEach((f) => c.drawRect(RECT, paint(f))))),
  drawPath: at((c) => shaders.forEach((f) => c.drawPath(P, paint(f)))),
});
const one = (name, ground, css, ...shaders) => ({ name, ground, html: box(css), draw: fills(...shaders) });

const PEARL = ['#B9C8FF', '#D9B8FF', '#FFB9D6', '#FFD6B0', '#C4F3DA', '#AEE6FF', '#B9C8FF'];
const RIM = 'radial-gradient(320px circle at 20% 0%,#fff,rgba(255,255,255,.35) 70%)';

const shadowed = (name, ground, body, list) => {
  const css = list.map(([x, y, b, c]) => `drop-shadow(${x}px ${y}px ${b}px ${c})`).join(' ');
  const draw = (k) => at((c) => layer(c, dropShadow(list, k), () => c.drawPath(P, paint(body))));
  const out = { 'sigma = blur': draw(1), 'sigma = blur / 2': draw(0.5) };
  if (list.length === 1)
    out['filter on the path paint, sigma = blur'] = at((c) => c.drawPath(P, paint(body, dropShadow(list, 1))));
  return { name, ground, html: box(body, { filter: css }), draw: out };
};

const BANDS = [
  ['M0 0H320V280H0Z', '#0F4148'],
  ['M0 56C64 20 128 94 200 60S290 34 320 53V280H0Z', '#1E6062'],
  ['M0 131C60 92 115 160 180 134S282 98 320 123V280H0Z', '#964A32'],
  ['M0 207C65 180 125 226 190 201S290 184 320 201V280H0Z', '#6B2440'],
];
const sceneSvg = (inner = '') =>
  `<svg viewBox="0 0 320 280" style="position:absolute;left:0;top:0;width:320px;height:280px">${inner}${BANDS.map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('')}</svg>`;
const drawScene = (c) => BANDS.forEach(([d, f]) => c.drawPath(svgPath(d), paint(f)));

const glass = (name, sigma, saturate, brightness, body) => {
  const m = cssMatrix(saturate, brightness);
  const css = `blur(${sigma}px) saturate(${saturate}) brightness(${brightness})`;
  const layered = (mode) => (c) => {
    drawScene(c);
    at(() =>
      clipped(c, P, () => {
        c.saveLayer(undefined, RECT, filters.tint(m, filters.blur(sigma, mode)));
        c.restore();
        c.drawRect(RECT, paint(body));
      }),
    )(c);
  };
  const shaded = (mode) => (c) => {
    drawScene(c);
    const region = record(w, h, (r) => {
      r.translate(-X, -Y);
      drawScene(r);
    }).makeShader(mode, mode, K.FilterMode.Linear, undefined, RECT);
    at(() =>
      clipped(c, P, () => {
        const e = sigma * 3;
        c.drawRect(K.LTRBRect(-e, -e, w + e, h + e), paint(region, filters.tint(m, filters.blur(sigma, T.Decal))));
        c.drawRect(RECT, paint(body));
      }),
    )(c);
  };
  return {
    name,
    gpu: true,
    ground: '#ffffff',
    html: sceneSvg() + box(body, { behind: css }),
    draw: {
      'saveLayer backdrop, Clamp': layered(T.Clamp),
      'saveLayer backdrop, Mirror': layered(T.Mirror),
      'scene picture shader over tile rect, Mirror, then blur': shaded(T.Mirror),
      'scene picture shader over tile rect, Clamp, then blur': shaded(T.Clamp),
    },
  };
};

const small = { w: 108, h: 78 };
const q = shape(small, 'squircle', 34);
const wall = (c, draw) => {
  c.save();
  c.translate(X, Y);
  draw(P);
  c.translate(132, 122);
  draw(svgPath(q.path));
  c.restore();
};

const dots = pattern(5, 5, (c) =>
  c.drawRect(
    K.XYWHRect(0, 0, 5, 5),
    paint(
      radial(2.5, 2.5, 1.5, 1.5, [
        ['#151614', 0, 1 / 1.5],
        ['transparent', 1],
      ]),
    ),
  ),
);
const dash = (angle, bw, bh) =>
  linear(
    angle,
    [
      ['#DCE2E4', '0px', '6px'],
      ['transparent', '6px', '12px'],
    ],
    { w: bw, h: bh, period: 12 },
  );
const punch = (x) =>
  radial(x, h / 2, 9.5, 9.5, [
    ['#DCE2E4', 0, 9 / 9.5],
    ['transparent', 1],
  ]);

const oklch = [
  ['oklch(.36 .1 202.4)', 'tone a'],
  ['oklch(.74 .135 202.4)', 'tone b'],
  ['oklch(.62 .19 352.4)', 'hot'],
  ['oklch(.74 .135 40)', 'tone b, hue 40'],
  ['oklch(.62 .19 140)', 'hot, hue 140'],
  ['oklch(.62 .19 264)', 'hot, hue 264'],
];

export const cases = [
  one('solid', '#D5DCD8', '#10201A', '#10201A'),
  one(
    'linear 165deg (porcelain c)',
    '#E4E8EB',
    'linear-gradient(165deg,#FCFDFD,#E9EDF0)',
    linear(165, [['#FCFDFD'], ['#E9EDF0']], tile),
  ),
  one(
    'linear 170deg, 3 stops (porcelain a)',
    '#E4E8EB',
    'linear-gradient(170deg,#C9D1D8,#DDE3E7 34%,#E3E8EC)',
    linear(170, [['#C9D1D8'], ['#DDE3E7', 0.34], ['#E3E8EC']], tile),
  ),
  one(
    'linear hard stops over solid (flaps split)',
    '#C5C9C8',
    'linear-gradient(transparent calc(50% - 1px),rgba(0,0,0,.75) calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px)),linear-gradient(rgba(255,255,255,.07),rgba(0,0,0,.16) 50%,rgba(255,255,255,.08) 50%,rgba(255,255,255,0)),#1B1D1E',
    '#1B1D1E',
    linear(
      180,
      [['rgba(255,255,255,.07)'], ['rgba(0,0,0,.16)', 0.5], ['rgba(255,255,255,.08)', 0.5], ['rgba(255,255,255,0)']],
      tile,
    ),
    linear(
      180,
      [
        ['transparent', '99px'],
        ['rgba(0,0,0,.75)', '99px', '101px'],
        ['transparent', '101px'],
      ],
      tile,
    ),
  ),
  one(
    'radial % ellipse (silicone a)',
    '#D8DED6',
    'radial-gradient(130% 130% at 30% 0,#55634B,#414D39)',
    radial(0.3 * w, 0, 1.3 * w, 1.3 * h, [['#55634B'], ['#414D39']]),
  ),
  one(
    'radial % 3 stops (remote slot c)',
    '#CFD1CC',
    'radial-gradient(120% 120% at 34% 20%,#E9785B,#CC4A2D 52%,#A4341B)',
    radial(0.34 * w, 0.2 * h, 1.2 * w, 1.2 * h, [['#E9785B'], ['#CC4A2D', 0.52], ['#A4341B']]),
  ),
  one(
    'radial px circle, alpha',
    '#8090A0',
    RIM,
    radial(0.2 * w, 0, 320, 320, [['#fff'], ['rgba(255,255,255,.35)', 0.7]]),
  ),
  one(
    'conic 210deg at 78% 112% (pearl a)',
    '#E9E8EE',
    `conic-gradient(from 210deg at 78% 112%,${PEARL.join()})`,
    conic(
      210,
      0.78 * w,
      1.12 * h,
      PEARL.map((c) => [c]),
    ),
  ),
  one(
    'conic, live rotation 247.3deg',
    '#E9E8EE',
    `conic-gradient(from 247.3deg at 78% 112%,${PEARL.join()})`,
    conic(
      247.3,
      0.78 * w,
      1.12 * h,
      PEARL.map((c) => [c]),
    ),
  ),
  one(
    'premultiplied: white to transparent',
    '#2348C6',
    'linear-gradient(165deg,rgba(255,255,255,.65),transparent 45%)',
    linear(165, [['rgba(255,255,255,.65)'], ['transparent', 0.45]], tile),
  ),
  {
    ...one(
      'CONTROL: same, unpremultiplied',
      '#2348C6',
      'linear-gradient(165deg,rgba(255,255,255,.65),transparent 45%)',
      linear(165, [['rgba(255,255,255,.65)'], ['transparent', 0.45]], { ...tile, flags: 0 }),
    ),
    control: true,
  },
  {
    name: 'repeating + position/size + punch (tickets slot)',
    ground: '#DCE2E4',
    html: box(
      'repeating-linear-gradient(90deg,#DCE2E4 0 6px,transparent 6px 12px) 0 0/100% 3px no-repeat,repeating-linear-gradient(0deg,#DCE2E4 0 6px,transparent 6px 12px) 0 0/3px 100% no-repeat,radial-gradient(circle at 0 50%,#DCE2E4 0 9px,transparent 9.5px),radial-gradient(circle at 100% 50%,#DCE2E4 0 9px,transparent 9.5px),#23345A',
    ),
    draw: {
      'one drawRect per layer, Repeat linear': at((c) =>
        clipped(c, P, () => {
          c.drawRect(RECT, paint('#23345A'));
          c.drawRect(RECT, paint(punch(w)));
          c.drawRect(RECT, paint(punch(0)));
          c.drawRect(K.XYWHRect(0, 0, 3, h), paint(dash(0, 3, h)));
          c.drawRect(K.XYWHRect(0, 0, w, 3), paint(dash(90, w, 3)));
        }),
      ),
    },
  },
  {
    name: 'dot raster 5px (paper d)',
    ground: '#D3D4CF',
    html: box(
      'linear-gradient(100deg,#E8E9E4 74%,transparent),radial-gradient(circle,#151614 0 1px,transparent 1.5px) 0 0/5px 5px,#E8E9E4',
    ),
    draw: {
      'picture shader, Repeat': at((c) =>
        clipped(c, P, () => {
          c.drawRect(RECT, paint('#E8E9E4'));
          c.drawRect(RECT, paint(dots));
          c.drawRect(RECT, paint(linear(100, [['#E8E9E4', 0.74], ['transparent']], tile)));
        }),
      ),
    },
  },
  shadowed('drop-shadow 0 10 14 (pearl)', '#E9E8EE', '#FFB9D6', [[0, 10, 14, 'rgba(70,60,110,.14)']]),
  shadowed('drop-shadow x2 (porcelain)', '#E4E8EB', '#F2F5F6', [
    [-5, -6, 7, 'rgba(255,255,255,.95)'],
    [7, 10, 11, 'rgba(84,104,124,.3)'],
  ]),
  shadowed('drop-shadow x3, zero blur (keys)', '#AEB9B5', '#F27A56', [
    [0, 4, 0, '#B4472A'],
    [0, 4, 0, '#B4472A'],
    [0, 5, 4, 'rgba(20,34,30,.32)'],
  ]),
  {
    name: 'one hard shadow for the wall (noon)',
    ground: '#F1C7B0',
    html: `<div style="position:absolute;inset:0;filter:drop-shadow(9px 11px 0 rgba(120,42,34,.42))">${box('linear-gradient(170deg,#CE3368,#BD2558)')}${box('#FFB843', { path: q.path, x: X + 132, y: Y + 122, bw: small.w, bh: small.h })}</div>`,
    draw: {
      'wall saveLayer with MakeDropShadow': (c) =>
        layer(c, dropShadow([[9, 11, 0, 'rgba(120,42,34,.42)']]), () => {
          let n = 0;
          wall(c, (p) => c.drawPath(p, paint(n++ ? '#FFB843' : linear(170, [['#CE3368'], ['#BD2558']], tile))));
        }),
    },
  },
  {
    name: 'evenodd rim 2px (pearl)',
    ground: '#A9A4C0',
    html: box('#D9B8FF', { ring: s.ring(2), rim: RIM }),
    draw: {
      'evenOdd path': at((c) => {
        c.drawPath(P, paint('#D9B8FF'));
        c.drawPath(evenOdd(s.ring(2)), paint(radial(0.2 * w, 0, 320, 320, [['#fff'], ['rgba(255,255,255,.35)', 0.7]])));
      }),
    },
  },
  ...oklch.map(([c, label]) => one(`oklch ${label}`, '#ffffff', c, c)),
  glass('glass: blur 14, saturate 1.7, brightness 1.08', 14, 1.7, 1.08, 'rgba(255,255,255,.12)'),
  glass('frost: blur 33.6, saturate 1.3', 33.6, 1.3, 1, 'rgba(255,255,255,.58)'),
  glass('smoke: blur 22.4, saturate 1.4', 22.4, 1.4, 1, 'rgba(8,12,18,.62)'),
  {
    name: 'shared window scene',
    ground: '#0E0D15',
    html: `<div style="position:absolute;left:${X}px;top:${Y}px;width:${w}px;height:${h}px"><div style="position:absolute;inset:0;overflow:visible;clip-path:path('${s.path}${shape(small).path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${(+a + 132).toFixed(2)} ${(+b + 122).toFixed(2)}`)}')"><div style="position:absolute;left:${-X}px;top:${-Y}px;width:320px;height:280px;transform:translate3d(-6.5px,3.2px,0)">${sceneSvg()}</div></div></div>`,
    draw: {
      'clipPath of joined outlines + translate': (c) => {
        const both = new K.PathBuilder();
        both.addPath(P);
        both.addPath(svgPath(q.path), 1, 0, 132, 0, 1, 122, 0, 0, 1);
        at(() =>
          clipped(c, both.detach(), () => {
            c.translate(-X - 6.5, -Y + 3.2);
            drawScene(c);
          }),
        )(c);
      },
    },
  },
];
