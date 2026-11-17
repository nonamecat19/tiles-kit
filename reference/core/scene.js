/* Кладка / ядро / сцена. Паралакс від курсора і прокрутки: --kl-mx, --kl-my (від -1 до 1), --kl-sy (px). */
(function (K) {
  K.scene = (el, o = {}) => {
    const mx = K.spring(0), my = K.spring(0), sy = K.spring(0), P = 60;
    const paint = () => { el.style.setProperty('--kl-mx', (mx.x / P).toFixed(4)); el.style.setProperty('--kl-my', (my.x / P).toFixed(4)); el.style.setProperty('--kl-sy', sy.x.toFixed(1)); };
    const tick = (dt) => { let on = false; for (const s of [mx, my, sy]) on = K.advance(s, dt, o.stiff || 60, 1) || on; paint(); return on; };
    const move = (e) => { if (K.calm()) return; const b = el.getBoundingClientRect(); mx.to = ((e.clientX - b.left) / b.width * 2 - 1) * P; my.to = ((e.clientY - b.top) / b.height * 2 - 1) * P; K.run(tick); };
    const rest = () => { mx.to = my.to = 0; K.run(tick); };
    const scroll = () => { if (K.calm()) return; sy.to = -el.getBoundingClientRect().top; K.run(tick); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', rest); addEventListener('scroll', scroll, { passive: true, capture: true });
    paint();
    return { destroy() { K.stop(tick); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', rest); removeEventListener('scroll', scroll, { capture: true }); } };
  };
})((globalThis.Kladka ??= {}));
