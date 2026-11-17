/* Кладка / ядро / розкладки. Чисті функції: блоки у клітинках -> місця у клітинках. */
(function (K) {
  // "6x3 4:4x2": 6x3 за замовчуванням, 4x2 коли колонок 4 або менше
  K.size = (text, cols) => {
    let best = null, lim = Infinity;
    for (const part of String(text || '1x1').trim().split(/\s+/)) {
      const m = part.match(/^(?:(\d+):)?(\d+)x(\d+)$/); if (!m) continue;
      const at = m[1] ? +m[1] : Infinity;
      if (cols <= at && at <= lim) { lim = at; best = [+m[2], +m[3]]; }
    }
    return best || [1, 1];
  };
  // "br:2x1 tl:1x1" -> { br:[2,1], tl:[1,1] }
  K.cuts = (text) => Object.fromEntries([...String(text || '').matchAll(/(tl|tr|br|bl):(\d+)x(\d+)/g)].map((m) => [m[1], [+m[2], +m[3]]]));
  const inCut = (it, x, y) => Object.entries(it.cut || {}).some(([c, [w, h]]) => (c[1] === 'l' ? x < w : x >= it.w - w) && (c[0] === 't' ? y < h : y >= it.h - h));
  K.cells = (it) => { const out = []; for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) if (!inCut(it, x, y)) out.push([x, y]); return out; };

  class Board {
    constructor(cols) { this.cols = cols; this.at = new Map(); this.rows = 0; }
    get(x, y) { return this.at.get(x + ',' + y); }
    fits(it, x, y) { return x >= 0 && x + it.w <= this.cols && (it.keep ? K.cells({ w: it.w, h: it.h }) : K.cells(it)).every(([a, b]) => !this.get(x + a, y + b)); }
    put(it, x, y) { it.x = x; it.y = y; K.cells(it).forEach(([a, b]) => this.at.set((x + a) + ',' + (y + b), it.id)); this.rows = Math.max(this.rows, y + it.h); }
  }
  K.Board = Board;

  const firstFit = (items, cols, keepOrder) => {
    const b = new Board(cols); let cy = 0, cx = 0;
    for (const it of items) {
      if (it.x != null) continue;
      search: for (let y = keepOrder ? cy : 0; ; y++) for (let x = keepOrder && y === cy ? cx : 0; x + it.w <= cols; x++) if (b.fits(it, x, y)) { place(b, it, x, y, items); if (keepOrder) { cy = y; cx = x + it.w; } break search; }
    }
    return b;
  };
  // Блок із data-slot стає точно у виріз господаря
  const place = (b, it, x, y, items) => {
    b.put(it, x, y);
    const free = Object.entries(it.cut || {});
    items.filter((s) => s.slot === it.id && s.x == null).forEach((s, i) => {
      const f = free[i]; if (!f) return; const [c, [w, h]] = f; s.w = w; s.h = h; s.cut = {};
      b.put(s, x + (c[1] === 'l' ? 0 : it.w - w), y + (c[0] === 't' ? 0 : it.h - h));
    });
  };

  K.layouts = {
    // Щільна: кожен блок стає в перше вільне місце
    dense: (items, cols) => firstFit(items, cols, false),
    // За порядком: блоки не перескакують один одного
    flow: (items, cols) => firstFit(items, cols, true),
    // Стовпчики: блок стає там, де стіна найнижча
    columns: (items, cols) => {
      const b = new Board(cols), sky = Array(cols).fill(0);
      for (const it of items) {
        if (it.x != null) continue;
        let bx = 0, by = Infinity;
        for (let x = 0; x + it.w <= cols; x++) { const y = Math.max(...sky.slice(x, x + it.w)); if (y < by) { by = y; bx = x; } }
        place(b, it, bx, by, items); for (let x = bx; x < bx + it.w; x++) sky[x] = by + it.h;
      }
      return b;
    },
    // Рядами: кожен ряд розтягнутий до краю
    rows: (items, cols) => {
      const b = new Board(cols); let row = [], sum = 0, y = 0;
      const flush = () => {
        if (!row.length) return; let rest = cols - sum; const h = Math.max(...row.map((i) => i.h));
        for (let i = 0; rest > 0; i = (i + 1) % row.length, rest--) row[i].w++;
        let x = 0; row.forEach((it) => { it.h = h; place(b, it, x, y, items); x += it.w; }); y += h; row = []; sum = 0;
      };
      items.forEach((it) => { if (it.slot && items.some((h) => h.id === it.slot && Object.keys(h.cut || {}).length)) return; if (sum + it.w > cols) flush(); row.push(it); sum += it.w; }); flush(); return b;
    },
    // Креслення: "aab|aac". Г-подібні блоки отримують вирізи самі
    areas: (items, cols, o) => {
      const map = o.areas[Object.keys(o.areas).map(Number).filter((n) => n <= cols).sort((a, b) => b - a)[0] ?? Object.keys(o.areas)[0]], b = new Board(map[0].length);
      items.forEach((it) => {
        const c = []; map.forEach((r, y) => [...r].forEach((ch, x) => ch === it.area && c.push([x, y]))); if (!c.length) return;
        const x0 = Math.min(...c.map((p) => p[0])), y0 = Math.min(...c.map((p) => p[1])); it.w = Math.max(...c.map((p) => p[0])) - x0 + 1; it.h = Math.max(...c.map((p) => p[1])) - y0 + 1;
        const has = (x, y) => map[y0 + y]?.[x0 + x] === it.area; it.cut = {};
        for (const k of ['tl', 'tr', 'br', 'bl']) {
          const X = (i) => (k[1] === 'l' ? i : it.w - 1 - i), Y = (i) => (k[0] === 't' ? i : it.h - 1 - i); let w = 0, h = 0;
          while (w < it.w && !has(X(w), Y(0))) w++; while (h < it.h && !has(X(0), Y(h))) h++; if (w && h) it.cut[k] = [w, h];
        }
        b.put(it, x0, y0);
      });
      return b;
    },
    // Стрічка: фіксована кількість рядів, росте вбік
    rail: (items, _c, o) => {
      const flip = (i) => { [i.w, i.h] = [i.h, i.w]; if (i.x != null) [i.x, i.y] = [i.y, i.x]; const c = {}; for (const [k, v] of Object.entries(i.cut || {})) c[{ tl: 'tl', br: 'br', tr: 'bl', bl: 'tr' }[k]] = [v[1], v[0]]; i.cut = c; };
      items.forEach((i) => { i.h = Math.min(i.h, o.rows); flip(i); }); const t = firstFit(items, o.rows, false); items.forEach(flip);
      const b = new Board(t.rows); items.forEach((i) => b.put(i, i.x, i.y)); b.rows = o.rows; return b;
    },
  };
  // Закрити дірки: блоки доростають у вільні клітинки праворуч і вниз
  K.fill = (b, items) => {
    const free = (x, y) => x < b.cols && y < b.rows && !b.get(x, y);
    items.forEach((it) => {
      if (it.x == null || it.slot) return; const c = it.cut || {};
      while (!c.tr && !c.br && Array.from({ length: it.h }, (_, i) => free(it.x + it.w, it.y + i)).every(Boolean)) { it.w++; b.put(it, it.x, it.y); }
      while (!c.bl && !c.br && Array.from({ length: it.w }, (_, i) => free(it.x + i, it.y + it.h)).every(Boolean)) { it.h++; b.put(it, it.x, it.y); }
    });
    return b;
  };
  K.pack = (items, cols, o = {}) => {
    items.forEach((it) => {
      it.x = it.y = null; if ((o.layout || 'dense') !== 'rail') it.w = Math.min(it.w, cols);
      for (const k in it.cut || {}) { const c = it.cut[k]; c[0] = Math.min(c[0], it.w - 1); c[1] = Math.min(c[1], it.h - 1); if (c[0] < 1 || c[1] < 1) delete it.cut[k]; }
    });
    // Спершу господарі: їхні вирізи займають свої блоки. Решта за порядком
    const hosted = (it) => it.slot && items.some((h) => h.id === it.slot && Object.keys(h.cut || {}).length);
    // Виріз із мешканцем зайнятий: чужі блоки туди не стають
    items.forEach((it) => { it.keep = items.some((s) => s.slot === it.id) && Object.keys(it.cut || {}).length > 0; });
    const list = [...items.filter((i) => !hosted(i)), ...items.filter(hosted)], b = K.layouts[o.layout || 'dense'](list, cols, o);
    return o.fill && o.layout !== 'rail' ? K.fill(b, items) : b;
  };
})((globalThis.Kladka ??= {}));
