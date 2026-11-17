/* Кладка / ядро / стіна. Зв'язує розкладку, форму й рух з елементами [data-tile].
   Налаштування беруться з CSS-змінних (--kl-gap, --kl-r, ...), тому тема може змінити все без JavaScript.
   Порядок: set({...}) > атрибут data-* > CSS-змінна > типове значення. */
(function (K) {
  const CORNERS = ['tl', 'tr', 'br', 'bl'], EDGES = ['l', 't', 'r', 'b'];
  const DEF = { gap: 12, r: 24, corner: 'round', joint: 'equal', stiff: 180, damp: .82, stretch: .6, stagger: 0, travel: 'glide', tilt: 0, quant: 0, ring: 1.5, aspect: 1, layout: 'dense', fill: 0, cell: 0, rows: 4, nest: 'cut', inset: 12, seat: 'concentric' };
  const BREAKS = { 0: 4, 560: 6, 740: 8, 1000: 12, 1500: 16 };
  const pairs = (t) => Object.fromEntries(String(t).split(',').map((p) => p.split(':').map(Number)));

  class Wall {
    constructor(el, opts = {}) {
      this.el = el; this.opts = { ...opts }; this.tiles = new Map(); this.sizes = {}; this.order = null; this.focused = null; this.cols = 0;
      this.tick = this.tick.bind(this); this.on = {};
      const on = (t, f, target = el, o) => { target.addEventListener(t, f, o); (this.off ??= []).push(() => target.removeEventListener(t, f, o)); };
      on('pointerdown', (e) => this.down(e)); on('pointermove', (e) => this.move(e)); on('pointerup', () => this.up()); on('pointercancel', () => this.up()); on('pointerleave', () => { if (!this.drag) this.hover(null); });
      on('keydown', (e) => this.key(e)); on('click', (e) => { if (this.editing && !e.target.closest('[data-free]')) { e.preventDefault(); e.stopPropagation(); } }, el, true);
      this.ro = new ResizeObserver(() => { const w = this.el.clientWidth; if (w && w !== this.width) this.update(this.width ? 'resize' : 'init'); }); this.ro.observe(el);
      this.mo = new MutationObserver(() => this.update('markup'));
      this.mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-tile', 'data-size', 'data-cut', 'data-slot', 'data-size-plain', 'data-area', 'data-layout', 'data-breaks', 'data-fill'] });
      const host = el.closest('[data-theme]'); if (host) this.mo.observe(host, { attributes: true, attributeFilter: ['data-theme'] });
      if (el.clientWidth) this.update('init');
    }
    token(css, name) {
      if (this.opts[name] != null) return this.opts[name];
      const raw = this.el.dataset[name] ?? css.getPropertyValue('--kl-' + name).trim(); if (raw === '' || raw == null) return DEF[name];
      const n = parseFloat(raw); return Number.isNaN(n) ? raw : n;
    }
    set(o) { Object.assign(this.opts, o); this.update('set'); return this; }
    items() {
      const seen = new Set();
      this.el.querySelectorAll(':scope > [data-tile]').forEach((el) => {
        const id = el.dataset.tile; seen.add(id);
        if (!this.tiles.has(id) || this.tiles.get(id).el !== el) this.tiles.set(id, { id, el, e: Object.fromEntries(EDGES.map((k) => [k, K.spring(0)])), c: Object.fromEntries(CORNERS.map((k) => [k, [K.spring(0), K.spring(0), K.spring(0)]])), r: Object.fromEntries(CORNERS.map((k) => [k, K.spring(0)])), m: K.spring(0), s: K.spring(100), rx: K.spring(0), ry: K.spring(0), wait: 0, fresh: true });
      });
      for (const id of this.tiles.keys()) if (!seen.has(id)) this.tiles.delete(id);
      const ids = [...seen]; this.order = this.order ? [...this.order.filter((i) => seen.has(i)), ...ids.filter((i) => !this.order.includes(i))] : ids;
      return this.order;
    }
    update(why) {
      const el = this.el, css = getComputedStyle(el), t = this.t = {}; for (const k in DEF) t[k] = this.token(css, k);
      const W = this.width = el.clientWidth; if (!W) return;
      const B = this.opts.breaks || (el.dataset.breaks ? pairs(el.dataset.breaks) : BREAKS), was = this.cols;
      let cols = this.opts.cols || B[Math.max(...Object.keys(B).map(Number).filter((n) => n <= W), 0)] || 4;
      const areas = this.opts.areas || (el.dataset.areas ? Object.fromEntries(el.dataset.areas.split(';').map((s) => { const [n, m] = s.split(':'); return [n, m.trim().split('|')]; })) : null);
      const items = this.items().map((id) => { const d = this.tiles.get(id).el.dataset, flat = t.nest === 'plain', [w, h] = this.sizes[id] || K.size((flat && d.sizePlain) || d.size, cols); return { id, w, h, cut: flat ? {} : K.cuts(d.cut), slot: flat ? undefined : d.slot, area: d.area }; });
      // Вставка: блок лишається цілим прямокутником, а мешканець сидить усередині нього
      const inner = [];
      if (t.nest === 'inset') items.forEach((it) => { const h = it.slot && items.find((x) => x.id === it.slot), c = h && Object.entries(h.cut || {})[0]; if (c) inner.push({ it, h, k: c[0], n: c[1] }); });
      if (t.nest === 'inset') items.forEach((it) => { it.cut = {}; });
      const board = K.pack(items.filter((i) => !inner.some((n) => n.it === i)), cols, { layout: t.layout, fill: +t.fill, rows: t.rows, areas }); cols = board.cols;
      const rail = t.layout === 'rail', g = t.gap, cw = rail ? t.cell || 60 : (W - (cols - 1) * g) / cols, ch = cw * t.aspect, px = (n) => n * (cw + g), py = (n) => n * (ch + g);
      const R = Math.min(t.r, cw / 2, ch / 2), J = K.joint(R, g, t.joint);
      Object.assign(this, { board, cols, cw, ch, R, J, placed: Object.fromEntries(items.map((i) => [i.id, i])) });
      inner.forEach(({ it, h, k, n }) => { it.w = Math.min(n[0], Math.max(1, h.w - 1)); it.h = Math.min(n[1], h.h); it.x = h.x + (k[1] === 'l' ? 0 : h.w - it.w); it.y = h.y + (k[0] === 't' ? 0 : h.h - it.h); it.inside = { host: h.id, k, W: px(it.w) - g - t.inset, H: Math.min(py(it.h) - g, py(h.h) - g - t.inset) - t.inset }; });
      const H = py(board.rows) - g; el.style.height = H + 'px'; if (rail) el.style.minWidth = px(cols) - g + 'px';
      el.style.setProperty('--kl-R', R.toFixed(2) + 'px'); el.style.setProperty('--kl-G', g + 'px'); el.dataset.cols = cols;
      const jump = why === 'init' || K.calm() || (why === 'resize' && was === cols && !this.moving);
      // Стіна могла зсунутися на сторінці (наприклад, відцентрована): компенсуємо, щоб блоки рушали з видимого місця
      const ox = el.offsetLeft, shift = (this.ox ?? ox) - ox; this.ox = ox;
      if (shift && !jump) for (const T of this.tiles.values()) { T.e.l.x += shift; T.e.r.x += shift; }
      items.forEach((it, i) => {
        const T = this.tiles.get(it.id); if (it.x == null) { T.el.style.visibility = 'hidden'; return; } T.el.style.visibility = '';
        let l = px(it.x), tp = py(it.y), r = px(it.x + it.w) - g, b = py(it.y + it.h) - g; const full = this.focused === it.id; if (full) { l = 0; tp = 0; r = px(cols) - g; b = H; }
        T.inside = it.inside || null;
        const far = Math.hypot((l + r - T.e.l.x - T.e.r.x) / 2, (tp + b - T.e.t.x - T.e.b.x) / 2);
        const go = (s, v) => { s.to = v; if (jump || T.fresh) { s.x = v; s.v = 0; } };
        if (T.inside) { const q = this.within(T, 'to'); T.next = null; T.s.to = 100; EDGES.forEach((e, n) => { go(T.e[e], q[n]); T.e[e].k = 1; }); }
        else if (!jump && !T.fresh && t.travel === 'fold' && far > cw * 1.2 && !(this.drag && this.drag.id === it.id)) { T.next = [l, tp, r, b]; T.s.to = 0; }
        else if (this.drag?.id !== it.id) { T.next = null; go(T.e.l, l); go(T.e.t, tp); go(T.e.r, r); go(T.e.b, b); K.lead(T.e.l, T.e.r, t.stretch); K.lead(T.e.t, T.e.b, t.stretch); if (T.s.to === 0) T.s.to = 100; }
        // Радіуси: зовнішній кут R, кут біля сусіда J
        const near = (x, y) => { const o = board.get(x, y); return o && o !== it.id; };
        for (const k of CORNERS) {
          const dx = k[1] === 'l' ? -1 : 1, dy = k[0] === 't' ? -1 : 1, x = dx < 0 ? it.x : it.x + it.w - 1, y = dy < 0 ? it.y : it.y + it.h - 1, c = full ? null : it.cut?.[k];
          go(T.r[k], !full && (near(x + dx, y) || near(x, y + dy)) ? J : R);
          if (T.inside) go(T.r[k], t.seat === 'round' ? Math.min(T.inside.W, T.inside.H) / 2 : Math.max(R - t.inset, Math.min(R, 6))); // concentric: спільний центр із кутом господаря
          const cx = c && (dx < 0 ? it.x + c[0] - 1 : it.x + it.w - c[0]), cy = c && (dy < 0 ? it.y + c[1] - 1 : it.y + it.h - c[1]);
          go(T.c[k][0], c ? c[0] * (cw + g) : 0); go(T.c[k][1], c ? c[1] * (ch + g) : 0); go(T.c[k][2], c ? (near(cx, cy) ? (this.opts.naive ? J : K.offset(J, g, t.corner)) : R) : 0);
        }
        go(T.m, J); T.wait = jump || this.drag || T.inside ? 0 : (it.x + it.y * 1.4) * t.stagger / 1000; T.fresh = false;
        T.el.style.setProperty('--kl-w', it.w); T.el.style.setProperty('--kl-h', it.h); T.el.toggleAttribute('data-full', full); T.el.toggleAttribute('data-away', !!this.focused && !full);
        T.window = getComputedStyle(T.el).getPropertyValue('--kl-window').trim() === '1';
      });
      if (this.editing) this.tiles.forEach((T) => { T.el.tabIndex = 0; });
      el.dataset.ready = ''; this.paint(); if (!jump) { this.moving = true; K.run(this.tick); } else if (why === 'resize') this.moving = false;
      el.dispatchEvent(new CustomEvent('kl-layout', { detail: this.info() })); if (was && was !== cols) el.dispatchEvent(new CustomEvent('kl-break', { detail: { from: was, to: cols } }));
    }
    // Місце вставки рахується від поточних країв господаря, тому вона рухається разом із ним
    within(T, key) { const { host, k, W, H } = T.inside, e = this.tiles.get(host).e, i = this.t.inset, l = k[1] === 'l' ? e.l[key] + i : e.r[key] - i - W, t = k[0] === 't' ? e.t[key] + i : e.b[key] - i - H; return [l, t, l + W, t + H]; }
    info() { return { cols: this.cols, rows: this.board.rows, cell: this.cw, gap: this.t.gap, r: this.R, joint: this.J, concave: K.offset(this.J, this.t.gap, this.t.corner), items: this.placed }; }
    tick(dt) {
      let on = false; const { stiff, damp } = this.t;
      for (const T of this.tiles.values()) {
        if (T.wait > 0) { T.wait -= dt; on = true; continue; }
        if (T.inside) { const q = this.within(T, 'x'); EDGES.forEach((e, n) => { T.e[e].to = q[n]; }); }
        const held = this.drag?.id === T.id || !!T.inside, k = held ? (T.inside ? 1600 : 900) : stiff, z = held ? 1 : damp;
        const all = [...EDGES.map((e) => T.e[e]), ...CORNERS.map((c) => T.r[c]), ...CORNERS.flatMap((c) => T.c[c]), T.m]; let mine = false;
        for (const s of all) if (s.x !== s.to || s.v) mine = K.advance(s, dt, k, z) || mine;
        for (const s of [T.s]) if (s.x !== s.to || s.v) mine = K.advance(s, dt, T.next || t0(T) ? 520 : 260, 1) || mine;
        for (const s of [T.rx, T.ry]) if (s.x !== s.to || s.v) mine = K.advance(s, dt, 160, .8) || mine;
        if (T.next && T.s.x < 6) { EDGES.forEach((e, i) => { T.e[e].x = T.e[e].to = T.next[i]; T.e[e].v = 0; }); T.next = null; T.s.to = 100; mine = true; }
        T.busy = mine; on = on || mine;
      }
      this.paint(); this.moving = on; if (!on) this.el.dispatchEvent(new CustomEvent('kl-rest')); return on;
    }
    paint() {
      const { quant: q, corner, ring, travel, tilt } = this.t; let win = '';
      for (const T of this.tiles.values()) {
        const Q = (v) => (q && T.busy ? Math.round(v / q) * q : v), l = Q(T.e.l.x), t = Q(T.e.t.x), W = Math.max(1, Q(T.e.r.x) - l), H = Math.max(1, Q(T.e.b.x) - t), st = T.el.style;
        const speed = Math.hypot(T.e.l.v + T.e.r.v, T.e.t.v + T.e.b.v) / 2; let s = (T.inside ? this.tiles.get(T.inside.host).s.x : T.s.x) / 100; if (travel === 'lift') s *= 1 - Math.min(.1, speed / 14000); if (this.drag?.id === T.id) s *= 1.03;
        const sh = { W, H, corner, mouth: T.m.x, r: { tl: T.r.tl.x, tr: T.r.tr.x, br: T.r.br.x, bl: T.r.bl.x }, cut: Object.fromEntries(CORNERS.map((c) => [c, T.c[c].map((v) => v.x)])) }, d = K.outline(sh);
        st.transform = `translate3d(${l.toFixed(2)}px,${t.toFixed(2)}px,0)` + (tilt && (T.rx.x || T.ry.x) ? ` perspective(900px) rotateX(${(T.rx.x / 20).toFixed(3)}deg) rotateY(${(T.ry.x / 20).toFixed(3)}deg)` : '') + (Math.abs(s - 1) > .0005 ? ` scale(${s.toFixed(4)})` : '');
        st.width = W.toFixed(2) + 'px'; st.height = H.toFixed(2) + 'px'; st.zIndex = T.inside ? (this.drag?.id === T.inside.host ? 6 : 3) : this.drag?.id === T.id ? 5 : T.id === this.focused ? 4 : speed > 60 ? 2 : '';
        st.setProperty('--kl-path', `path("${d}")`); st.setProperty('--kl-ring', `path(evenodd,"${d}${K.outline({ ...sh, inset: ring })}")`);
        if (T.window) win += K.outline({ ...sh, x: l, y: t });
      }
      if (win || this.hadWin) { this.el.style.setProperty('--kl-windows', `path("${win || 'M0 0Z'}")`); this.hadWin = !!win; }
      const g = this.el.querySelector(':scope > [data-grip]'), S = g && this.editing && this.tiles.get(this.sel); if (g) { g.style.display = S ? '' : 'none'; if (S) g.style.transform = `translate3d(${S.e.r.x - 18}px,${S.e.b.x - 18}px,0)`; }
    }
    // --- Дії ---
    local(e) { const b = this.el.getBoundingClientRect(), k = b.width / this.el.offsetWidth || 1; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; }
    hover(T, x = 0, y = 0) {
      if (K.calm()) return; const a = this.t?.tilt || 0; if (!a) return;
      for (const o of this.tiles.values()) { if (o !== T) { o.rx.to = o.ry.to = 0; } } if (T) { const W = T.e.r.x - T.e.l.x, H = T.e.b.x - T.e.t.x; T.ry.to = (x / W - .5) * 2 * a * 20; T.rx.to = (.5 - y / H) * 2 * a * 20; } K.run(this.tick);
    }
    edit(on) { this.editing = on; this.el.toggleAttribute('data-edit', on); this.tiles.forEach((T) => { if (on) T.el.tabIndex = 0; else T.el.removeAttribute('tabindex'); }); this.pick(on ? this.sel || this.order[0] : null); this.paint(); return this; }
    pick(id) { this.sel = id; this.tiles.forEach((T) => T.el.toggleAttribute('data-sel', T.id === id)); }
    focus(id) { this.focused = this.focused === id ? null : id; this.update('focus'); return this; }
    host(id) { const it = this.placed[id]; return it?.slot && this.placed[it.slot] ? it.slot : id; }
    down(e) {
      if (!this.editing || e.target.closest('[data-free]')) return; const [x, y] = this.local(e), grip = e.target.closest('[data-grip]'), n = e.target.closest('[data-tile]'); if (!grip && !n) return;
      const id = grip ? this.sel : this.host(n.dataset.tile), T = this.tiles.get(id); this.pick(id); e.preventDefault(); T.el.focus({ preventScroll: true });
      this.drag = { id, size: !!grip, x, y, l: T.e.l.x, t: T.e.t.x, W: T.e.r.x - T.e.l.x, H: T.e.b.x - T.e.t.x, at: 0, sx: x, sy: y, pid: e.pointerId }; this.el.dataset.drag = grip ? 'size' : 'move'; this.paint();
    }
    move(e) {
      const [x, y] = this.local(e); for (const T of this.tiles.values()) { T.el.style.setProperty('--kl-px', (x - T.e.l.x).toFixed(0) + 'px'); T.el.style.setProperty('--kl-py', (y - T.e.t.x).toFixed(0) + 'px'); }
      const D = this.drag;
      if (!D) { const n = e.target.closest?.('[data-tile]'), T = n && this.tiles.get(n.dataset.tile); return this.hover(T, T && x - T.e.l.x, T && y - T.e.t.x); }
      // Захоплюємо вказівник лише після справжнього руху, інакше губиться подвійне натискання
      if (!D.live) { if (Math.hypot(x - D.sx, y - D.sy) < 4) return; D.live = true; this.el.setPointerCapture?.(D.pid); }
      const T = this.tiles.get(D.id), P = this.cw + this.t.gap, Q = this.ch + this.t.gap, now = performance.now(), it = this.placed[D.id];
      if (D.size) {
        const W = Math.max(this.cw * .7, D.W + x - D.x), H = Math.max(this.ch * .7, D.H + y - D.y); T.e.l.to = D.l; T.e.t.to = D.t; T.e.r.to = D.l + W; T.e.b.to = D.t + H;
        const w = Math.max(1, Math.min(this.cols, Math.round((W + this.t.gap) / P))), h = Math.max(1, Math.min(8, Math.round((H + this.t.gap) / Q))); if (w !== it.w || h !== it.h) { this.sizes[D.id] = [w, h]; this.update('edit'); const p = this.placed[D.id]; D.x += p.x * P - D.l; D.y += p.y * Q - D.t; D.l = p.x * P; D.t = p.y * Q; }
      } else {
        const l = D.l + x - D.x, t = D.t + y - D.y; T.e.l.to = l; T.e.r.to = l + D.W; T.e.t.to = t; T.e.b.to = t + D.H; T.e.l.k = T.e.r.k = T.e.t.k = T.e.b.k = 1;
        const o = this.board.get(Math.floor(x / P), Math.floor(y / Q)), to = o && this.host(o);
        if (to && to !== D.id && now - D.at > 220) { D.at = now; const a = this.order, i = a.indexOf(D.id), j = a.indexOf(to); a.splice(i, 1); a.splice(j, 0, D.id); this.update('edit'); }
      }
      K.run(this.tick);
    }
    up() { if (!this.drag) return; this.drag = null; delete this.el.dataset.drag; this.update('drop'); }
    key(e) {
      if (e.key === 'Escape' && this.focused) return this.focus(null); if (!this.editing || !e.target.matches('[data-tile]')) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
      const id = this.host(e.target.dataset.tile), it = this.placed[id]; this.pick(id);
      if (e.shiftKey) this.sizes[id] = [Math.max(1, Math.min(this.cols, it.w + d[0])), Math.max(1, Math.min(8, it.h + d[1]))]; else { const a = this.order, i = a.indexOf(id), j = Math.max(0, Math.min(a.length - 1, i + d[0] + d[1])); a.splice(i, 1); a.splice(j, 0, id); } this.update('edit');
    }
    // --- Стан: можна зберегти й повернути ---
    save() { return { order: [...this.order], sizes: { ...this.sizes } }; }
    load(s) { this.order = s?.order ? [...s.order] : null; this.sizes = { ...(s?.sizes || {}) }; this.update('load'); return this; }
    destroy() { K.stop(this.tick); this.ro.disconnect(); this.mo.disconnect(); this.off.forEach((f) => f()); }
  }
  const t0 = (T) => T.s.x < 99 && T.s.to === 100;
  K.Wall = Wall; K.wall = (el, o) => new Wall(el, o);
})((globalThis.Kladka ??= {}));
