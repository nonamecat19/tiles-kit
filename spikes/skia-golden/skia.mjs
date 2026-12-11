import CanvasKitInit from 'canvaskit-wasm';
import { offset, outline } from '@tiles-kit/core/pure';
import { converter } from 'culori';

export const K = await CanvasKitInit();
export const DPR = 3;
export const VIEW = { w: 320, h: 280 };
const PREMUL = 1;
const { TileMode: T, BlendMode: B } = K;
const toRgb = converter('rgb');

export function color(css) {
  const c = toRgb(css === 'transparent' ? 'rgba(0,0,0,0)' : css);
  const v = (n) => Math.round(Math.min(1, Math.max(0, n)) * 255) / 255;
  return K.Color4f(v(c.r), v(c.g), v(c.b), c.alpha ?? 1);
}

export function shape(tile, corner = 'squircle', r = 34, gap = 12) {
  const { w, h, cut } = tile;
  const spec = {
    W: w,
    H: h,
    corner,
    mouth: r,
    r: { tl: r, tr: r, br: r, bl: r },
    cut: cut ? { br: [cut[0], cut[1], offset(r, gap, corner), gap] } : {},
  };
  return { path: outline(spec), ring: (n) => outline(spec) + outline({ ...spec, inset: n }) };
}

export const svgPath = (d) => K.Path.MakeFromSVGString(d);

export function evenOdd(d) {
  const b = new K.PathBuilder();
  b.addPath(svgPath(d));
  b.setFillType(K.FillType.EvenOdd);
  return b.detach();
}

function stops(list, length) {
  const flat = list.flatMap(([c, ...at]) =>
    (at.length ? at : [null]).map((p) => [c, p === null ? null : typeof p === 'string' ? parseFloat(p) / length : p]),
  );
  if (flat[0][1] === null) flat[0][1] = 0;
  if (flat.at(-1)[1] === null) flat.at(-1)[1] = 1;
  for (let i = 1; i < flat.length; i++) {
    if (flat[i][1] !== null) continue;
    let j = i;
    while (flat[j][1] === null) j++;
    for (let n = i; n < j; n++)
      flat[n][1] = flat[i - 1][1] + ((flat[j][1] - flat[i - 1][1]) * (n - i + 1)) / (j - i + 1);
  }
  return { colors: flat.map((s) => color(s[0])), pos: flat.map((s) => s[1]) };
}

export function linear(angle, list, { w, h, x = 0, y = 0, period = 0, flags = PREMUL }) {
  const a = (angle * Math.PI) / 180;
  const s = Math.sin(a);
  const c = -Math.cos(a);
  const length = Math.abs(w * s) + Math.abs(h * c);
  const p = [x + w / 2 - (s * length) / 2, y + h / 2 - (c * length) / 2];
  const span = period || length;
  const g = stops(list, span);
  return K.Shader.MakeLinearGradient(
    p,
    [p[0] + s * span, p[1] + c * span],
    g.colors,
    g.pos,
    period ? T.Repeat : T.Clamp,
    undefined,
    flags,
  );
}

export function radial(cx, cy, rx, ry, list, flags = PREMUL) {
  const g = stops(list, rx);
  const m = K.Matrix.multiply(K.Matrix.translated(cx, cy), K.Matrix.scaled(rx, ry));
  return K.Shader.MakeRadialGradient([0, 0], 1, g.colors, g.pos, T.Clamp, m, flags);
}

export function conic(from, cx, cy, list) {
  const g = stops(list, 1);
  return K.Shader.MakeSweepGradient(
    cx,
    cy,
    g.colors,
    g.pos,
    T.Clamp,
    K.Matrix.rotated(((from - 90) * Math.PI) / 180, cx, cy),
    PREMUL,
  );
}

export function paint(fill, filter) {
  const p = new K.Paint();
  p.setAntiAlias(true);
  if (typeof fill === 'string') p.setColor(color(fill));
  else if (fill) p.setShader(fill);
  if (filter) p.setImageFilter(filter);
  return p;
}

export function record(w, h, draw) {
  const r = new K.PictureRecorder();
  const c = r.beginRecording(K.XYWHRect(0, 0, w, h));
  draw(c);
  return r.finishRecordingAsPicture();
}

export const pattern = (w, h, draw) =>
  record(w, h, draw).makeShader(T.Repeat, T.Repeat, K.FilterMode.Linear, undefined, K.XYWHRect(0, 0, w, h));

export const dropShadow = (list, k = 1) =>
  list.reduce(
    (input, [dx, dy, blur, c]) => K.ImageFilter.MakeDropShadow(dx, dy, blur * k, blur * k, color(c), input),
    null,
  );

export function layer(canvas, filter, draw) {
  canvas.saveLayer(paint(null, filter));
  draw();
  canvas.restore();
}

export function clipped(canvas, path, draw) {
  canvas.save();
  canvas.clipPath(path, K.ClipOp.Intersect, true);
  draw();
  canvas.restore();
}

export function cssMatrix(saturate, brightness) {
  const s = saturate;
  const b = brightness;
  return [
    (0.213 + 0.787 * s) * b,
    (0.715 - 0.715 * s) * b,
    (0.072 - 0.072 * s) * b,
    0,
    0,
    (0.213 - 0.213 * s) * b,
    (0.715 + 0.285 * s) * b,
    (0.072 - 0.072 * s) * b,
    0,
    0,
    (0.213 - 0.213 * s) * b,
    (0.715 - 0.715 * s) * b,
    (0.072 + 0.928 * s) * b,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
  ];
}

export const filters = {
  blur: (sigma, mode) => K.ImageFilter.MakeBlur(sigma, sigma, mode, null),
  tint: (m, input) => K.ImageFilter.MakeColorFilter(K.ColorFilter.MakeMatrix(m), input),
};

export function render(ground, draw) {
  const W = VIEW.w * DPR;
  const H = VIEW.h * DPR;
  const surface = K.MakeSurface(W, H);
  const canvas = surface.getCanvas();
  canvas.clear(color(ground));
  canvas.scale(DPR, DPR);
  draw(canvas);
  surface.flush();
  const px = canvas.readPixels(0, 0, {
    width: W,
    height: H,
    colorType: K.ColorType.RGBA_8888,
    alphaType: K.AlphaType.Unpremul,
    colorSpace: K.ColorSpace.SRGB,
  });
  const data = Buffer.from(px);
  surface.delete();
  return { width: W, height: H, data };
}

export { B, T };
