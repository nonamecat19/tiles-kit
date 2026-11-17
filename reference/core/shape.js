/* Кладка / ядро / форма. Контур блока з вирізами та радіусами, узгодженими через проміжок. */
(function (K) {
  // Радіус паралельного контуру на відстані gap: дуги мають спільний центр
  K.offset = (r, gap, corner) => (corner === 'bevel' ? r + gap * (2 - Math.SQRT2) : r + gap);
  // Кут, що дивиться на сусіда. equal: як усі; gap: стик тим гостріший, чим вужчий шов
  K.joint = (R, gap, mode) => (mode === 'gap' ? Math.min(R, gap) : typeof mode === 'number' ? Math.min(R, mode) : R);

  // s: { W, H, r:{tl,tr,br,bl}, mouth, cut:{br:[w,h,concave]}, corner, inset, x, y }
  K.outline = (s) => {
    const { W, H, r, cut = {}, mouth = 0, corner = 'round', inset = 0, x = 0, y = 0 } = s, v = [];
    const c = (k) => cut[k] && cut[k][0] > .5 && cut[k][1] > .5 && cut[k];
    let a = c('tl'); a ? v.push([0, a[1], mouth], [a[0], a[1], -a[2]], [a[0], 0, mouth]) : v.push([0, 0, r.tl]);
    a = c('tr'); a ? v.push([W - a[0], 0, mouth], [W - a[0], a[1], -a[2]], [W, a[1], mouth]) : v.push([W, 0, r.tr]);
    a = c('br'); a ? v.push([W, H - a[1], mouth], [W - a[0], H - a[1], -a[2]], [W - a[0], H, mouth]) : v.push([W, H, r.br]);
    a = c('bl'); a ? v.push([a[0], H, mouth], [a[0], H - a[1], -a[2]], [0, H - a[1], mouth]) : v.push([0, H, r.bl]);
    const n = v.length, dir = v.map((p, i) => { const q = v[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, L]; });
    const rad = v.map((p) => Math.abs(p[2]));
    // Сусідні дуги не повинні перекривати одна одну на спільній стороні
    const k = rad.map(() => 1); dir.forEach((d, i) => { const j = (i + 1) % n, sum = rad[i] + rad[j]; if (sum > d[2]) { const f = d[2] / sum; k[i] = Math.min(k[i], f); k[j] = Math.min(k[j], f); } });
    let out = '';
    v.forEach((p, i) => {
      const e = dir[(i + n - 1) % n], b = dir[i], cx = p[2] >= 0;
      const px = x + p[0] + (-e[1] - b[1]) * inset, py = y + p[1] + (e[0] + b[0]) * inset, f = corner === 'bevel' ? inset * (2 - Math.SQRT2) : inset;
      const t = Math.max(0, rad[i] * k[i] + (cx ? -f : f)), X = (m) => (px - e[0] * m).toFixed(2) + ' ' + (py - e[1] * m).toFixed(2), Y = (m) => (px + b[0] * m).toFixed(2) + ' ' + (py + b[1] * m).toFixed(2);
      out += (i ? 'L' : 'M') + X(t);
      if (t < .05) return;
      out += corner === 'bevel' ? 'L' + Y(t) : corner === 'squircle' ? `C${X(t * .3)} ${Y(t * .3)} ${Y(t)}` : `A${t.toFixed(2)} ${t.toFixed(2)} 0 0 ${cx ? 1 : 0} ${Y(t)}`;
    });
    return out + 'Z';
  };
})((globalThis.Kladka ??= {}));
