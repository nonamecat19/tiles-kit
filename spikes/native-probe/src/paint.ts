'worklet';
import type { SkCanvas, Skia as SkiaValue } from '@shopify/react-native-skia';
import type { Frame } from '@tiles-kit/core/worklet';
import type { Theme } from './themes';

const SRC_OVER = 3;
const CLAMP = 0;
const DECAL = 3;
const INTERSECT = 1;
const EVEN_ODD = 1;
const PREMUL = 1;

export interface Scene {
  width: number;
  height: number;
  bands: { path: string; color: string }[];
}

export function paintScene(Skia: typeof SkiaValue, canvas: SkCanvas, scene: Scene): void {
  for (const band of scene.bands) {
    const path = Skia.Path.MakeFromSVGString(band.path);
    if (!path) continue;
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(band.color));
    canvas.drawPath(path, paint);
  }
}

export interface Look {
  tone: string;
  glass: boolean;
}

export type ShadowMode = 'none' | 'filter' | 'mask' | 'layer';

export function paintTile(
  Skia: typeof SkiaValue,
  canvas: SkCanvas,
  f: Frame,
  look: Look,
  theme: Theme,
  mode: ShadowMode,
  withRim: boolean,
): void {
  const px = 0.2;
  const py = 0;
  const path = Skia.Path.MakeFromSVGString(f.path);
  if (!path) return;
  canvas.save();
  canvas.translate(f.x, f.y);
  if (f.scale !== 1) {
    canvas.translate(f.w / 2, f.h / 2);
    canvas.scale(f.scale, f.scale);
    canvas.translate(-f.w / 2, -f.h / 2);
  }

  if (look.glass) {
    canvas.save();
    canvas.clipPath(path, INTERSECT, true);
    const s = 1.7;
    const b = 1.08;
    const m = [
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
    const blur = Skia.ImageFilter.MakeBlur(14, 14, CLAMP, null);
    const backdrop = Skia.ImageFilter.MakeColorFilter(Skia.ColorFilter.MakeMatrix(m), blur);
    canvas.saveLayer(undefined, Skia.XYWHRect(0, 0, f.w, f.h), backdrop);
    canvas.restore();
    canvas.drawColor(Skia.Color('rgba(255,255,255,0.12)'), SRC_OVER);
    canvas.restore();
    canvas.restore();
    return;
  }

  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const fill = theme.body[look.tone]!;
  if (fill.type === 'solid') {
    paint.setColor(Skia.Color(fill.color));
  } else {
    const cx = fill.at[0] * f.w;
    const cy = fill.at[1] * f.h;
    const local = Skia.Matrix();
    local.translate(cx, cy);
    local.rotate(((fill.from - 90) * Math.PI) / 180);
    local.translate(-cx, -cy);
    paint.setShader(
      Skia.Shader.MakeSweepGradient(
        cx,
        cy,
        fill.colors.map((c) => Skia.Color(c)),
        null,
        CLAMP,
        local,
        PREMUL,
      ),
    );
  }
  if (theme.shadow && mode === 'mask') {
    const { dx, dy, blur, color } = theme.shadow;
    const soft = Skia.Paint();
    soft.setAntiAlias(true);
    soft.setColor(Skia.Color(color));
    soft.setMaskFilter(Skia.MaskFilter.MakeBlur(0, blur, true));
    canvas.save();
    canvas.translate(dx, dy);
    canvas.drawPath(path, soft);
    canvas.restore();
  }
  if (theme.shadow && mode === 'filter') {
    const { dx, dy, blur, color } = theme.shadow;
    paint.setImageFilter(Skia.ImageFilter.MakeDropShadow(dx, dy, blur, blur, Skia.Color(color), null));
  }
  canvas.drawPath(path, paint);

  if (withRim && theme.rim && f.ring) {
    const both = Skia.Path.MakeFromSVGString(f.ring);
    if (both) {
      const ring = Skia.PathBuilder.MakeFromPath(both).setFillType(EVEN_ODD).build();
      const rim = Skia.Paint();
      rim.setAntiAlias(true);
      rim.setShader(
        Skia.Shader.MakeRadialGradient(
          { x: px * f.w, y: py * f.h },
          theme.rim.radius,
          theme.rim.colors.map((c) => Skia.Color(c)),
          [0, theme.rim.stop],
          CLAMP,
          undefined,
          PREMUL,
        ),
      );
      canvas.drawPath(ring, rim);
    }
  }
  canvas.restore();
}

export function paintAll(
  Skia: typeof SkiaValue,
  canvas: SkCanvas,
  frames: Frame[],
  looks: Record<string, Look>,
  theme: Theme,
  mode: ShadowMode,
  rim: boolean,
): void {
  if (mode === 'layer' && theme.shadow) {
    const { dx, dy, blur, color } = theme.shadow;
    const layer = Skia.Paint();
    layer.setImageFilter(Skia.ImageFilter.MakeBlur(blur, blur, DECAL, null));
    canvas.saveLayer(layer);
    const ink = Skia.Paint();
    ink.setAntiAlias(true);
    ink.setColor(Skia.Color(color));
    for (const f of frames) {
      const path = Skia.Path.MakeFromSVGString(f.path);
      if (!path) continue;
      canvas.save();
      canvas.translate(f.x + dx, f.y + dy);
      canvas.drawPath(path, ink);
      canvas.restore();
    }
    canvas.restore();
  }
  const top = Math.max(0, ...frames.map((f) => f.z));
  for (let z = 0; z <= top; z++)
    for (const f of frames) if (f.z === z) paintTile(Skia, canvas, f, looks[f.id]!, theme, mode, rim);
}
