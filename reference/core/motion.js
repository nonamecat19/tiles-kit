/* Кладка / ядро / рух. Пружини на краях блока: контур перераховується щокадру, тому кути й текст не спотворюються. */
(function (K) {
  const STEP = 1 / 240;
  // Пружина: x значення, v швидкість, to ціль, k жорсткість
  K.spring = (x) => ({ x, v: 0, to: x, k: 1 });
  K.advance = (s, dt, stiff, damp) => {
    const k = stiff * s.k, c = 2 * damp * Math.sqrt(k);
    for (let t = dt; t > 0; t -= STEP) { const h = Math.min(t, STEP); s.v += (k * (s.to - s.x) - c * s.v) * h; s.x += s.v * h; }
    if (Math.abs(s.to - s.x) < .08 && Math.abs(s.v) < 2) { s.x = s.to; s.v = 0; return false; }
    return true;
  };
  // Передній край жорсткіший, задній м'якший: блок витягується в бік руху
  K.lead = (a, b, stretch) => {
    const da = a.to - a.x, db = b.to - b.x; a.k = b.k = 1;
    if (stretch && da * db > 0 && Math.min(Math.abs(da), Math.abs(db)) > 2) { const f = 1 + stretch * 1.3, s = 1 - stretch * .5; if (da > 0) { b.k = f; a.k = s; } else { a.k = f; b.k = s; } }
  };
  // Один спільний цикл кадрів; зупиняється, коли всі стоять
  const live = new Set(); let id = 0, last = 0;
  const frame = (now) => { const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; live.forEach((f) => { if (!f(dt)) live.delete(f); }); id = live.size ? requestAnimationFrame(frame) : 0; };
  K.run = (f) => { live.add(f); if (!id) { last = performance.now(); id = requestAnimationFrame(frame); } };
  K.stop = (f) => live.delete(f);
  K.calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
})((globalThis.Kladka ??= {}));
