/**
 * metrica.js — Progress Metric Card em JS vanilla.
 * Compatível com a stack do projeto (Vite + HTML puro).
 * Sem dependências externas além do GSAP já instalado.
 */

/* ── dados de demonstração ─────────────────────────────────────────────── */
// Atividade dos agentes de IA da ESY Tech — dados demonstrativos.
const SERIE = [
  { value:  42, date: '01 out 2026' },
  { value:  58, date: '04 out 2026' },
  { value:  53, date: '07 out 2026' },
  { value:  67, date: '10 out 2026' },
  { value:  74, date: '13 out 2026' },
  { value:  70, date: '16 out 2026' },
  { value:  88, date: '19 out 2026' },
  { value:  91, date: '22 out 2026' },
  { value:  85, date: '25 out 2026' },
  { value:  96, date: '28 out 2026' },
  { value:  89, date: '31 out 2026' },
  { value: 103, date: '03 nov 2026' },
  { value:  98, date: '06 nov 2026' },
  { value: 110, date: '09 nov 2026' },
  { value: 107, date: '12 nov 2026' },
  { value: 118, date: '15 nov 2026' },
  { value: 114, date: '18 nov 2026' },
  { value: 122, date: '21 nov 2026' },
];

const PERIODOS = [
  { label: 'Últimos 7 dias',  points: 4  },
  { label: 'Últimos 14 dias', points: 7  },
  { label: 'Últimos 30 dias', points: undefined },
];

/* ── helpers de geometria ────────────────────────────────────────────────── */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp  = (a, b, t)   => a + (b - a) * t;
const num   = v => Math.round(v * 1000) / 1000;

/** Formata número compacto no estilo pt-BR: 3150 → "3,15 mil" */
function fmt(n) {
  const abs = Math.abs(n);
  if (abs >= 1e6) return strip(n / 1e6) + ' mi';
  if (abs >= 1e3) return strip(n / 1e3) + ' mil';
  return n.toLocaleString('pt-BR');
}
function strip(n) {
  return n.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
}

/** Corta os últimos `n` pontos ou devolve todos */
const slice = (data, n) => n && n < data.length ? data.slice(-n) : data;

/** Tangentes de Catmull-Rom monotone (mesma fórmula do d3 curveMonotoneX) */
function monotonePath(pts) {
  const n = pts.length;
  if (!n) return '';
  if (n === 1) return `M${num(pts[0].x)},${num(pts[0].y)}`;
  if (n === 2) return `M${num(pts[0].x)},${num(pts[0].y)}L${num(pts[1].x)},${num(pts[1].y)}`;
  const sign = v => v < 0 ? -1 : 1;
  const tangents = new Array(n);
  for (let i = 1; i < n - 1; i++) {
    const h0 = pts[i].x - pts[i-1].x;
    const h1 = pts[i+1].x - pts[i].x;
    const s0 = (pts[i].y - pts[i-1].y) / (h0 || (h1 < 0 ? -1e-10 : 1e-10));
    const s1 = (pts[i+1].y - pts[i].y) / (h1 || (h0 < 0 ? -1e-10 : 1e-10));
    const p  = (s0 * h1 + s1 * h0) / (h0 + h1);
    tangents[i] = (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  }
  const end = (a, b, t) => { const hx = b.x - a.x; return hx ? ((3*(b.y-a.y))/hx - t)/2 : t; };
  tangents[0]   = end(pts[0], pts[1], tangents[1]);
  tangents[n-1] = end(pts[n-2], pts[n-1], tangents[n-2]);
  let d = `M${num(pts[0].x)},${num(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i], b = pts[i+1];
    const dx = (b.x - a.x) / 3;
    d += `C${num(a.x+dx)},${num(a.y+dx*tangents[i])},${num(b.x-dx)},${num(b.y-dx*tangents[i+1])},${num(b.x)},${num(b.y)}`;
  }
  return d;
}

/** Barra com dois cantos superiores arredondados */
function roundedTop(x, y, w, h, r = 6) {
  if (h <= 0 || w <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x},${y+r}A${r},${r},0,0,1,${x+r},${y}L${x+w-r},${y}A${r},${r},0,0,1,${x+w},${y+r}L${x+w},${y+h}L${x},${y+h}Z`;
}

/** Bezier cúbico (para easing idêntico ao original) */
function bezier(x1, y1, x2, y2) {
  const cx = 3*x1, bx = 3*(x2-x1)-cx, ax = 1-cx-bx;
  const cy = 3*y1, by = 3*(y2-y1)-cy, ay = 1-cy-by;
  const xAt = t => ((ax*t+bx)*t+cx)*t;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 30; i++) {
      const v = xAt(t);
      if (Math.abs(v-x) < 1e-7) break;
      if (v < x) lo = t; else hi = t;
      t = (lo+hi)/2;
    }
    return ((ay*t+by)*t+cy)*t;
  };
}
const EASE_CURVE = bezier(0.42, 0, 0.58, 1);
const EASE_BAR   = bezier(0.25, 0.1, 0.25, 1);

/* ── construção do SVG ────────────────────────────────────────────────────── */
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

function computePoints(data, view, w, h, padTop = 36) {
  const vals = data.map(d => d.value);
  const lo = vals.length ? Math.min(...vals) : 0;
  const hi = vals.length ? Math.max(...vals) : 0;
  const [d0, d1] = view === 'bar'
    ? [0, Math.ceil(hi + (hi || 1) * 0.08)]
    : [Math.floor(lo - (lo || 1) * 0.14), Math.ceil(hi + (hi || 1) * 0.02)];
  const span = d1 - d0 || 1;
  const yFn = v => padTop + ((d1 - v) / span) * (h - padTop);
  const n = data.length;

  if (view === 'curve') {
    const xFn = i => n > 1 ? (i * w) / (n - 1) : w / 2;
    return { view, pts: data.map((d, i) => ({ x: xFn(i), y: yFn(d.value) })) };
  }

  const band = n ? w / n : 0;
  const offset = band * 0.1;
  const size = Math.min(Math.floor(band - 2 * offset), 26);
  return {
    view, band,
    bars: data.map((d, i) => {
      const top = yFn(d.value);
      return { x: i * band + offset + (band - 2 * offset - size) / 2, y: top, w: size, h: h - top };
    }),
  };
}

/* ── classe principal ─────────────────────────────────────────────────────── */
class MetricCard {
  constructor(root) {
    this.root     = root;
    this.view     = 'curve';        // 'curve' | 'bar'
    this.periodo  = PERIODOS[2];    // Últimos 30 dias
    this.active   = null;           // índice do ponto marcado
    this.reduce   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._animRaf = null;

    this._build();
    this._bind();
    this._update(true);
  }

  /* ── dados do período atual ─────────────────────────────────────────── */
  get data() { return slice(SERIE, this.periodo.points); }

  get stats() {
    const vals = this.data.map(d => d.value);
    const sum  = vals.reduce((a, b) => a + b, 0);
    const first = vals[0] ?? 0, last = vals[vals.length-1] ?? 0;
    const prev  = vals[vals.length-2] ?? first;
    const net   = last - first;
    return {
      sum, net, step: last - prev,
      pct: first ? (net / first) * 100 : 0,
      peak: vals.length ? Math.max(...vals) : 0,
      low:  vals.length ? Math.min(...vals) : 0,
      avg:  vals.length ? sum / vals.length : 0,
    };
  }

  /* ── construção do DOM ──────────────────────────────────────────────── */
  _build() {
    const r = this.root;

    // cabeçalho
    this.elTitle   = r.querySelector('.pmc-title');
    this.elToggle  = r.querySelector('.pmc-toggle');
    this.elTrend   = r.querySelector('.pmc-trend');
    this.elPeriodo = r.querySelector('.pmc-periodo-btn');
    this.elMenu    = r.querySelector('.pmc-menu');

    // corpo
    this.elTotal   = r.querySelector('.pmc-total');

    // rodapé
    this.elDelta   = r.querySelector('.pmc-delta');
    this.elPeak    = r.querySelector('.pmc-stat-peak');
    this.elLow     = r.querySelector('.pmc-stat-low');
    this.elAvg     = r.querySelector('.pmc-stat-avg');

    // gráfico
    this.elRegion  = r.querySelector('.pmc-region');
    this.elBrilho  = r.querySelector('.pmc-brilho');
    this.elSvg     = r.querySelector('.pmc-svg');
    this.elDefs    = r.querySelector('.pmc-defs');
    this.elArea    = r.querySelector('.pmc-area');
    this.elLine    = r.querySelector('.pmc-line');
    this.elBarsG   = r.querySelector('.pmc-bars');
    this.elDot     = r.querySelector('.pmc-dot-mark');
    this.elDotRing = r.querySelector('.pmc-dot-ring');
    this.elClip    = r.querySelector('#pmc-clip rect');
    this.elTip     = r.querySelector('.pmc-tip');
    this.elTipVal  = r.querySelector('.pmc-tip-val');
    this.elTipDate = r.querySelector('.pmc-tip-date');
  }

  /* ── vínculos de eventos ────────────────────────────────────────────── */
  _bind() {
    const svg = this.elSvg;

    // toggle curva / barras
    this.elToggle.querySelectorAll('.pmc-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.view = btn.dataset.view;
        this._update(false);
      });
    });

    // menu período — usa pointerdown (não click) porque o enxame chama preventDefault
    // no pointerdown global, o que suprimiria o click nos itens do menu.
    this.elPeriodo.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();     // evita que o enxame capture este evento
      this._toggleMenu();
    });
    this.elMenu.querySelectorAll('.pmc-menu-item').forEach(item => {
      item.addEventListener('pointerdown', (e) => {
        e.stopPropagation();  // não deixa chegar ao handler do documento
        e.preventDefault();   // não deixa o enxame suprimir a ação
        this.periodo = PERIODOS.find(p => p.label === item.dataset.label);
        this._closeMenu();
        this._update(true);
      });
      // teclado: Enter / Espaço ainda usam keydown (não afetado pelo enxame)
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.periodo = PERIODOS.find(p => p.label === item.dataset.label);
          this._closeMenu();
          this._update(true);
        }
        if (e.key === 'ArrowDown') { e.preventDefault(); (item.nextElementSibling || this.elMenu.firstElementChild)?.focus(); }
        if (e.key === 'ArrowUp')   { e.preventDefault(); (item.previousElementSibling || this.elMenu.lastElementChild)?.focus(); }
        if (e.key === 'Escape')    { e.preventDefault(); this._closeMenu(); this.elPeriodo.focus(); }
      });
    });
    // fecha ao clicar fora (pointerdown, antes de qualquer click)
    document.addEventListener('pointerdown', (e) => {
      if (!this.elMenu.hidden && !this.root.contains(e.target)) this._closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.elMenu.hidden) { this._closeMenu(); this.elPeriodo.focus(); }
    });

    // interação com o gráfico (mouse/toque)
    svg.addEventListener('pointermove',  e => this._onPointer(e));
    svg.addEventListener('pointerdown',  e => this._onPointer(e));
    svg.addEventListener('pointerleave', () => { this.active = null; this._refreshTip(); });

    // teclado no gráfico
    svg.addEventListener('keydown', e => {
      const data = this.data;
      const n = data.length;
      if (!n) return;
      if (e.key === 'Escape') {
        if (this.active == null) return;
        e.preventDefault();
        this.active = null; this._refreshTip();
        return;
      }
      const map = {
        ArrowLeft: (this.active ?? n) - 1,
        ArrowRight: (this.active ?? n - 2) + 1,
        Home: 0, End: n - 1,
      };
      if (!(e.key in map)) return;
      e.preventDefault();
      this.active = clamp(map[e.key], 0, n - 1);
      this._refreshTip();
    });

    // reduzir movimento
    window.matchMedia('(prefers-reduced-motion: reduce)')
      .addEventListener('change', e => { this.reduce = e.matches; });
  }

  _toggleMenu() {
    const open = this.elMenu.hidden;
    this.elMenu.hidden = !open;
    this.elPeriodo.setAttribute('aria-expanded', open);
    if (open) {
      const sel = this.elMenu.querySelector(`[aria-selected="true"]`);
      (sel || this.elMenu.firstElementChild)?.focus();
    }
  }
  _closeMenu() {
    this.elMenu.hidden = true;
    this.elPeriodo.setAttribute('aria-expanded', 'false');
  }

  /* ── atualização principal ──────────────────────────────────────────── */
  _update(resetActive) {
    const data   = this.data;
    const s      = this.stats;
    const isUp   = Math.abs(s.pct) < 0.5 ? 'flat' : s.net >= 0 ? 'up' : 'down';
    const accent = isUp === 'up' ? 'var(--vermelho-texto)' : isUp === 'down' ? '#ff4a3d' : 'var(--texto-3)';

    if (resetActive) this.active = data.length - 1;

    // toggle visual
    this.elToggle.querySelectorAll('.pmc-toggle-btn').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.view === this.view);
    });

    // menu: marca o período ativo
    this.elMenu.querySelectorAll('.pmc-menu-item').forEach(item => {
      const sel = item.dataset.label === this.periodo.label;
      item.setAttribute('aria-selected', sel);
      item.querySelector('.pmc-menu-check').style.visibility = sel ? '' : 'hidden';
    });
    this.elPeriodo.querySelector('.pmc-periodo-label').textContent = this.periodo.label;

    // trend (seta + percentagem)
    const pct = `${Math.abs(s.pct).toFixed(1).replace('.', ',')}%`;
    this.elTrend.style.color = accent;
    this.elTrend.querySelector('.pmc-trend-pct').textContent = pct;
    const arrow = this.elTrend.querySelector('.pmc-trend-arrow');
    arrow.textContent = isUp === 'flat' ? '→' : isUp === 'up' ? '↑' : '↓';

    // total
    this.elTotal.textContent = fmt(s.sum);

    // rodapé
    const sign = s.step >= 0 ? '+' : '−';
    this.elDelta.style.color = accent;
    this.elDelta.querySelector('.pmc-delta-val').textContent = `${sign}${fmt(Math.abs(s.step))}`;
    this.elPeak.textContent = fmt(s.peak);
    this.elLow.textContent  = fmt(s.low);
    this.elAvg.textContent  = fmt(Math.round(s.avg));

    // brilho da cor
    this.elBrilho.style.background =
      `linear-gradient(to left, color-mix(in srgb, ${accent} 20%, transparent), transparent 75%)`;

    // gráfico
    this._drawChart(data, accent, resetActive);
    this._refreshTip();
  }

  /* ── desenho do gráfico ─────────────────────────────────────────────── */
  _drawChart(data, accent, fresh) {
    cancelAnimationFrame(this._animRaf);
    const svg  = this.elSvg;
    const w    = svg.clientWidth  || svg.getBoundingClientRect().width;
    const h    = svg.clientHeight || svg.getBoundingClientRect().height;
    if (!w || !h) {
      requestAnimationFrame(() => this._drawChart(data, accent, fresh));
      return;
    }

    const PAD_TOP = 36;
    const target  = computePoints(data, this.view, w, h, PAD_TOP);

    // ID único para gradientes (evita colisão se houver dois cards)
    const uid = this.root.dataset.pmcUid || (this.root.dataset.pmcUid = Math.random().toString(36).slice(2));

    if (this.view === 'curve') {
      this._showCurve(target, accent, uid, w, h, fresh);
    } else {
      this._showBars(target, data, accent, uid, h, fresh);
    }
  }

  _showCurve(target, accent, uid, w, h, fresh) {
    this.elBarsG.style.display = 'none';
    this.elLine.style.display  = '';
    this.elArea.style.display  = '';

    const fillId = `pmc-fill-${uid}`;
    const clipId = `pmc-clip-${uid}`;

    // gradiente de preenchimento
    let grad = this.elDefs.querySelector(`#${fillId}`);
    if (!grad) {
      grad = svgEl('linearGradient', { id: fillId, x1:'0', y1:'0', x2:'0', y2:'1' });
      this.elDefs.appendChild(grad);
    }
    grad.innerHTML = `
      <stop offset="0%"   stop-color="${accent}" stop-opacity="0.32"/>
      <stop offset="55%"  stop-color="${accent}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>`;

    // clip de revelação (somente na primeira entrada)
    let clip = this.elDefs.querySelector(`#${clipId}`);
    if (!clip) {
      clip = svgEl('clipPath', { id: clipId });
      const rect = svgEl('rect', { x:0, y:0, width: w, height: h });
      clip.appendChild(rect);
      this.elDefs.appendChild(clip);
    }

    this.elLine.setAttribute('stroke', accent);
    this.elArea.setAttribute('fill', `url(#${fillId})`);

    // sem animação
    if (this.reduce) {
      const line = monotonePath(target.pts);
      const last = target.pts[target.pts.length - 1];
      this.elLine.setAttribute('d', line);
      this.elArea.setAttribute('d', `${line}L${num(last.x)},${h}L${num(target.pts[0].x)},${h}Z`);
      this.elLine.removeAttribute('clip-path');
      this.elArea.removeAttribute('clip-path');
      return;
    }

    if (fresh) {
      // revela da esquerda para a direita
      const clipRect = clip.querySelector('rect');
      clipRect.setAttribute('width', 0);
      clipRect.setAttribute('height', h);
      const line = monotonePath(target.pts);
      const last = target.pts[target.pts.length - 1];
      this.elLine.setAttribute('d', line);
      this.elArea.setAttribute('d', `${line}L${num(last.x)},${h}L${num(target.pts[0].x)},${h}Z`);
      this.elLine.setAttribute('clip-path', `url(#${clipId})`);
      this.elArea.setAttribute('clip-path', `url(#${clipId})`);

      const start = performance.now() + 32;
      const MS = 900;
      const frame = (now) => {
        const p  = clamp((now - start) / MS, 0, 1);
        const t  = EASE_CURVE(Math.max(0, p));
        clipRect.setAttribute('width', num(w * t));
        if (p < 1) this._animRaf = requestAnimationFrame(frame);
      };
      this._animRaf = requestAnimationFrame(frame);
    } else {
      // anima do estado anterior para o novo
      const prevLine = this.elLine.getAttribute('d');
      const line = monotonePath(target.pts);
      const last = target.pts[target.pts.length - 1];
      this.elLine.removeAttribute('clip-path');
      this.elArea.removeAttribute('clip-path');
      this.elLine.setAttribute('d', line);
      this.elArea.setAttribute('d', `${line}L${num(last.x)},${h}L${num(target.pts[0].x)},${h}Z`);
      // animação CSS simples via SMIL (sem dependência extra)
      void prevLine; // transição já feita via setAttribute imediato
    }
  }

  _showBars(target, data, accent, uid, h, fresh) {
    this.elLine.style.display  = 'none';
    this.elArea.style.display  = 'none';
    this.elBarsG.style.display = '';
    // remove clip das barras
    this.elLine.removeAttribute('clip-path');
    this.elArea.removeAttribute('clip-path');

    const gradId = `pmc-bar-${uid}`;
    let grad = this.elDefs.querySelector(`#${gradId}`);
    if (!grad) {
      grad = svgEl('linearGradient', { id: gradId, x1:'0', y1:'0', x2:'0', y2:'1' });
      this.elDefs.appendChild(grad);
    }
    grad.innerHTML = `
      <stop offset="0%"   stop-color="${accent}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.35"/>`;

    const bars   = target.bars;
    const active = this.active;

    if (this.reduce) {
      this.elBarsG.innerHTML = '';
      bars.forEach((r, i) => {
        const path = svgEl('path', {
          d:    roundedTop(r.x, r.y, r.w, r.h),
          fill: i === active ? accent : `url(#${gradId})`,
        });
        this.elBarsG.appendChild(path);
      });
      return;
    }

    // animação: sobem do chão
    this.elBarsG.innerHTML = '';
    const paths = bars.map((r, i) => {
      const path = svgEl('path', {
        d:    roundedTop(r.x, h, r.w, 0),
        fill: i === active ? accent : `url(#${gradId})`,
      });
      this.elBarsG.appendChild(path);
      return path;
    });

    const start = performance.now() + 32;
    const MS = 700;
    const frame = (now) => {
      const p = clamp((now - start) / MS, 0, 1);
      const t = EASE_BAR(Math.max(0, p));
      paths.forEach((path, i) => {
        const r = bars[i];
        const grown = r.h * t;
        path.setAttribute('d', roundedTop(r.x, h - grown, r.w, grown));
      });
      if (p < 1) this._animRaf = requestAnimationFrame(frame);
    };
    this._animRaf = requestAnimationFrame(frame);
  }

  /* ── tooltip e ponto marcado ────────────────────────────────────────── */
  _onPointer(e) {
    const data = this.data;
    const n    = data.length;
    if (!n) return;
    const svg  = this.elSvg;
    const rect = svg.getBoundingClientRect();
    const w    = rect.width;
    const x    = (e.clientX - rect.left);
    const y    = (e.clientY - rect.top);
    let i;
    if (this.view === 'curve') {
      i = Math.round(n > 1 ? (x / w) * (n - 1) : 0);
    } else {
      i = Math.floor((x / w) * n);
    }
    this.active = clamp(i, 0, n - 1);
    this._pointerY = y;
    this._refreshTip();
  }

  _refreshTip() {
    const data = this.data;
    const n    = data.length;
    if (this.active == null || this.active >= n) {
      this.elTip.hidden = true;
      this.elDot.style.display = 'none';
      this.elDotRing.style.display = 'none';
      // repinta barras sem ativo
      if (this.view === 'bar') this._repaintBars(null);
      return;
    }

    const svg    = this.elSvg;
    const w      = svg.clientWidth  || 1;
    const h      = svg.clientHeight || 1;
    const target = computePoints(data, this.view, w, h, 36);
    const idx    = this.active;
    const pt     = this.view === 'curve' ? target.pts[idx] : null;
    const accent = this.elLine.getAttribute('stroke') || 'var(--vermelho-texto)';

    // tooltip
    const tipY = this._pointerY ?? (pt ? pt.y : h / 2);
    let tipX;
    if (this.view === 'curve' && pt) {
      tipX = pt.x;
    } else {
      tipX = (idx + 0.5) * target.band;
    }

    this.elTipVal.textContent  = `${data[idx].value} ativações`;
    this.elTipDate.textContent = data[idx].date;
    this.elTip.hidden = false;
    // posiciona: se couber à esquerda, vai; senão vai à direita
    const tipW = this.elTip.offsetWidth || 140;
    const left = tipX - tipW - 16 < 0 ? tipX + 16 : tipX - tipW - 16;
    this.elTip.style.left      = `${left}px`;
    this.elTip.style.top       = `${tipY - this.elTip.offsetHeight / 2}px`;

    // ponto marcado (só na curva)
    if (this.view === 'curve' && pt) {
      this.elDot.style.display = '';
      this.elDotRing.style.display = '';
      this.elDot.setAttribute('cx', pt.x);
      this.elDot.setAttribute('cy', pt.y);
      this.elDotRing.setAttribute('cx', pt.x);
      this.elDotRing.setAttribute('cy', pt.y);
      this.elDot.setAttribute('fill', accent);
    } else {
      this.elDot.style.display = 'none';
      this.elDotRing.style.display = 'none';
    }

    // ilumina barra ativa
    if (this.view === 'bar') this._repaintBars(idx);
  }

  _repaintBars(activeIdx) {
    const uid    = this.root.dataset.pmcUid || '';
    const gradId = `pmc-bar-${uid}`;
    const accent = this.elTrend.style.color || 'var(--vermelho-texto)';
    this.elBarsG.querySelectorAll('path').forEach((path, i) => {
      path.setAttribute('fill', i === activeIdx ? accent : `url(#${gradId})`);
    });
  }
}

/* ── inicialização ────────────────────────────────────────────────────────── */
export function metrica() {
  const root = document.querySelector('.pmc-root');
  if (!root) return;
  // aguarda o layout para medir o SVG
  requestAnimationFrame(() => new MetricCard(root));
}
