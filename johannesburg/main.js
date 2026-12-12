/* Scroll engine: every .scene is a tall section with a sticky .pin. Each frame we compute its
   progress p (0..1) and hand it to the scene's update function. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = window.JHB, NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (p, a, b) => cl((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const rect = uv => ({ x: uv[0], y: -uv[3], width: uv[2] - uv[0], height: uv[3] - uv[1] });
const poly = pts => 'M' + pts.map(p => p[0] + ' ' + (-p[1])).join('L');
const pad = (n, w) => String(n).padStart(w, '0');
const scenes = {};

/* drawable path helper: sets dash so that draw(t) reveals t of the stroke */
function drawable(node) { const L = node.getTotalLength(); node.style.strokeDasharray = L; node.style.strokeDashoffset = L; return t => node.style.strokeDashoffset = L * (1 - cl(t)); }
function shape(b, parent, attrs = {}) {
  return b.id === 'dome'
    ? el('ellipse', { cx: (b.uv[0] + b.uv[2]) / 2, cy: -(b.uv[1] + b.uv[3]) / 2, rx: (b.uv[2] - b.uv[0]) / 2, ry: (b.uv[3] - b.uv[1]) / 2, ...attrs }, parent)
    : el('rect', { ...rect(b.uv), ...attrs }, parent);
}

/* ---------- HERO ---------- */
(() => {
  const svg = $('#hero-svg'); svg.setAttribute('viewBox', '-230 -120 420 240');
  const g = el('g', {}, svg), draws = [];
  D.roads.forEach(r => { const n = el('path', { d: poly(r.p), class: 's', 'stroke-width': r.v === 'secondary' ? .9 : .35, opacity: .35 }, g); draws.push([drawable(n), 0, .5]); });
  const site = el('path', { d: poly(D.site) + 'Z', class: 's', 'stroke-width': .7 }, g); draws.push([drawable(site), .1, .6]);
  D.buildings.forEach((b, i) => { const n = shape(b, g, { class: 's', 'stroke-width': .6 }); draws.push([drawable(n), .3 + i * .05, .8 + i * .03]); });
  const still = $('#hero .still'), ttl = $('#hero .ttl'), end = $('#hero .end'), hint = $('#hero .hint');
  scenes.hero = p => {
    const d = seg(p, 0, .42); draws.forEach(([f, a, b]) => f(ease(seg(d, a, b))));
    const r = ease(seg(p, .4, .85)); still.style.clipPath = `circle(${r * 130}vmax at 46% 56%)`;
    g.style.opacity = 1 - seg(p, .6, .8);
    ttl.style.opacity = 1 - seg(p, .45, .62); ttl.style.transform = `translateY(${-seg(p, .4, .65) * 60}px)`;
    end.style.opacity = seg(p, .8, .92); hint.style.opacity = 1 - seg(p, 0, .06);
    still.firstElementChild.style.transform = `scale(${1.12 - .12 * seg(p, .4, 1)})`;
  };
})();

/* ---------- 1 BRIEF ---------- */
(() => {
  const ps = $$('#papers .paper'), rot = [-5, 6, -2], from = [[-40, 120], [60, 120], [0, 130]];
  scenes.brief = p => {
    ps.forEach((im, i) => { const t = ease(seg(p, i * .26, i * .26 + .24)); im.style.opacity = cl(t * 3); im.style.transform = `translate(${lerp(from[i][0], 0, t)}vw,${lerp(from[i][1], 0, t)}vh) rotate(${lerp(rot[i] * 5, rot[i], t)}deg) scale(${lerp(1.25, 1, t)})`; });
  };
})();

/* ---------- 1b CATCH ---------- */
(() => {
  const im = $$('#catch-fr img'), v = $('#catch-v'), q = $('#quote'), text = 'As controlled as possible, with little up to AI imagination.';
  let cur = -1;
  scenes.catch = p => {
    im[0].style.transform = `scale(${1.1 - .1 * seg(p, 0, .5)})`; im[1].style.opacity = ease(seg(p, .48, .54)); im[1].style.transform = `scale(${1.1 - .1 * seg(p, .48, 1)})`;
    const k = p < .28 ? 0 : p < .5 ? 1 : p < .58 ? 2 : 3;
    if (k !== cur) { cur = k; v.className = 'verdict' + (k === 1 || k === 3 ? ' on fail' : ''); v.textContent = k === 1 ? 'Invented wall' : k === 3 ? '1.3–1.5× too big' : ''; }
    q.textContent = text.slice(0, Math.round(seg(p, .78, .94) * text.length));
  };
})();

/* ---------- 2 SITE ---------- */
(() => {
  const svg = el('svg', { viewBox: '-330 -300 640 560' }, $('#sitemap'));
  const gR = el('g', {}, svg), gC = el('g', {}, svg), gT = el('g', {}, svg), gS = el('g', {}, svg);
  const roads = D.roads.map(r => drawable(el('path', { d: poly(r.p), class: 's', 'stroke-width': { secondary: 3, secondary_link: 2, tertiary: 1.8, residential: 1.2 }[r.v] || .7, opacity: r.v === 'footway' ? .3 : .55 }, gR)));
  [['Winnie Mandela Dr', -205, 60, -84], ['Witkoppen Rd', -10, 150, -6]].forEach(([t, x, y, a]) => { const n = el('text', { x, y, 'font-size': 9, fill: 'currentColor', transform: `rotate(${a} ${x} ${y})`, opacity: .7 }, gR); n.textContent = t; });
  const ctx = D.context.map(c => el('path', { d: poly(c) + 'Z', fill: 'currentColor', 'fill-opacity': .1, stroke: 'currentColor', 'stroke-width': .5, opacity: 0 }, gC));
  const zs = D.terrain.map(t => t[2]), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const col = t => { const a = [63, 110, 140], b = [154, 139, 79], c = [178, 74, 48]; const m = t < .5 ? [a, b, t * 2] : [b, c, (t - .5) * 2]; return `rgb(${m[0].map((v, i) => Math.round(lerp(v, m[1][i], m[2]))).join(',')})`; };
  const ter = D.terrain.map(t => { const k = (t[2] - z0) / (z1 - z0); return [el('circle', { cx: t[0], cy: -t[1], r: 0, fill: col(k), opacity: .85 }, gT), k]; });
  const site = el('path', { d: poly(D.site) + 'Z', class: 's dimc', 'stroke-width': 2.2 }, gS), dsite = drawable(site);
  const fill = el('path', { d: poly(D.site) + 'Z', fill: 'var(--accent)', opacity: 0 }, gS);
  const lab = el('text', { x: -38, y: 12, 'font-size': 15, 'text-anchor': 'middle', fill: 'var(--accent)', opacity: 0 }, gS); lab.textContent = '2.46 ha';
  scenes.site = p => {
    const a = seg(p, 0, .2); roads.forEach((f, i) => f(ease(seg(a, i / roads.length * .6, i / roads.length * .6 + .4))));
    const b = seg(p, .2, .4); ctx.forEach((n, i) => n.setAttribute('opacity', seg(b, i / ctx.length * .7, i / ctx.length * .7 + .3)));
    const c = seg(p, .4, .62); ter.forEach(([n, k]) => n.setAttribute('r', 3.2 * ease(seg(c, k * .7, k * .7 + .3))));
    gT.style.opacity = 1 - .6 * seg(p, .68, .8);
    dsite(ease(seg(p, .64, .82))); fill.setAttribute('opacity', .14 * seg(p, .8, .9)); lab.setAttribute('opacity', seg(p, .84, .92));
    const z = lerp(1, 1.9, ease(seg(p, .66, .95))); svg.style.transform = `scale(${z}) translate(${lerp(0, 3, seg(p, .66, .95))}%,${lerp(0, -1, seg(p, .66, .95))}%)`;
  };
})();

/* ---------- 3 PLAN ---------- */
(() => {
  const svg = el('svg', { viewBox: '-146 -58 216 162' }, $('#plansvg'));
  const parts = [];
  const add = (node, a, b) => parts.push([drawable(node), a, b]);
  add(el('path', { d: poly(D.site) + 'Z', class: 's', 'stroke-width': .5 }, svg), 0, .25);
  const fills = [];
  D.buildings.forEach((b, i) => { fills.push(shape(b, svg, { fill: 'var(--accent)', opacity: 0 })); add(shape(b, svg, { class: 's', 'stroke-width': .55 }), .18 + i * .05, .45 + i * .05); });
  const bays = D.bays.map(b => el('rect', { ...rect(b), fill: 'none', stroke: 'currentColor', 'stroke-width': .18, opacity: 0 }, svg));
  const trees = D.trees.map(t => el('circle', { cx: t[0], cy: -t[1], r: 0, fill: '#5E8A4E' }, svg));
  const labels = [['SPORTS DOME', -96, 9], ['SKYFITNESS', -17, -24], ['MEDICAL', 23, -24], ['SHOPS', -35, 36], ['PARKING 165', 22, 34]].map(([t, x, y]) => { const n = el('text', { x, y, 'text-anchor': 'middle', 'font-size': 3.4, fill: 'currentColor', opacity: 0 }, svg); n.textContent = t; return n; });
  const dims = [[-50.5, -46, 15.5, -46, 66], [-49, 62, -21, 62, 28], [-130.4, 62, -62.4, 62, 68]].map(([x1, y1, x2, y2, m]) => { const l = el('line', { x1, y1, x2, y2, class: 's dimc', 'stroke-width': .35 }, svg); const t = el('text', { x: (x1 + x2) / 2, y: y1 - 1.8, 'text-anchor': 'middle', 'font-size': 3.4, fill: 'var(--accent)' }, svg); return [drawable(l), t, m]; });
  const wrap = $('#plansvg'), imgs = $('#planimgs'), im = $$('#planimgs img');
  scenes.plan = p => {
    const d = seg(p, 0, .24); parts.forEach(([f, a, b]) => f(ease(seg(d, a, b))));
    fills.forEach((f, i) => f.setAttribute('opacity', .13 * seg(d, .55 + i * .04, .75 + i * .04)));
    bays.forEach((b, i) => b.setAttribute('opacity', .55 * seg(d, .6 + i / bays.length * .25, .65 + i / bays.length * .25)));
    trees.forEach((t, i) => t.setAttribute('r', 1.7 * ease(seg(d, .75 + i / trees.length * .15, .85 + i / trees.length * .15))));
    labels.forEach((l, i) => l.setAttribute('opacity', seg(d, .8 + i * .03, .9 + i * .03)));
    dims.forEach(([f, t, m], i) => { const k = ease(seg(p, .2 + i * .02, .27 + i * .02)); f(k); t.textContent = k > 0 ? (m * k).toFixed(1) + ' m' : ''; });
    const x = seg(p, .29, .34); wrap.style.opacity = 1 - x; imgs.style.opacity = x;
    const a = ease(seg(p, .47, .53)), b = ease(seg(p, .69, .75));
    im[1].style.opacity = a; im[2].style.opacity = b;
    im.forEach((n, i) => { const t = [x, a, b][i]; n.style.filter = `blur(${(1 - t) * 14}px)`; n.style.transform = `scale(${1.05 - .05 * t})`; });
  };
})();

/* ---------- 4 FLOORS ---------- */
(() => {
  const lv = $$('#floors .lv');
  scenes.floors = p => {
    const t = ease(seg(p, .05, .5)), gap = lerp(0, 150, ease(seg(p, .3, .85)));
    lv.forEach((n, i) => {
      n.style.transform = `rotateX(${lerp(0, 58, t)}deg) rotateZ(${lerp(0, -32, t)}deg) translateZ(${(i - 1) * gap + (i * 2)}px)`;
      n.style.opacity = i === 0 ? 1 : seg(p, .08 + i * .06, .2 + i * .06);
      $('span', n).style.opacity = seg(p, .5, .65);
    });
  };
})();

/* ---------- 5 MODEL ---------- */
(() => {
  const im = $$('#model-fr img'), tag = $('#model-tag'), names = ['Forma massing', 'First model, 7 December', 'First model, patio'];
  scenes.model = p => { const a = ease(seg(p, .28, .38)), b = ease(seg(p, .61, .71)); im[1].style.opacity = a; im[2].style.opacity = b; im.forEach((n, i) => n.style.transform = `scale(${1.08 - .08 * seg(p, i * .33, i * .33 + .4)})`); tag.textContent = names[b > .5 ? 2 : a > .5 ? 1 : 0]; };
})();

/* ---------- 6 CAMERAS ---------- */
(() => {
  const svg = $('#cam-svg');
  el('path', { d: poly(D.site) + 'Z', fill: 'var(--accent)', 'fill-opacity': .25, stroke: 'var(--accent)', 'stroke-width': 4 }, svg);
  D.buildings.forEach(b => shape(b, svg, { fill: 'currentColor', opacity: .5 }));
  const pos = {}; const dots = {};
  for (const [name, o] of Object.entries(D.orbits)) {
    const [h, tilt, dist] = o, tg = o[4] || [-38, -22], r = dist * Math.sin(tilt * Math.PI / 180), a = h * Math.PI / 180;
    const x = tg[0] - Math.sin(a) * r, y = tg[1] - Math.cos(a) * r; pos[name] = [x, -y, tg[0], -tg[1]];
    dots[name] = el('circle', { cx: x, cy: -y, r: 11, fill: 'currentColor', opacity: .45 }, svg);
  }
  const ray = el('line', { stroke: 'var(--gold)', 'stroke-width': 5, 'stroke-dasharray': '10 8' }, svg), act = el('circle', { r: 20, fill: 'var(--gold)' }, svg);
  const order = ['drone-020', 'wide-090', 'drone-140', 'high-180', 'drone-260', 'plaza-030'];
  const T = $('#cam-t'), A = $('#cam-a'), datum = $('#cam-datum'), tag = $('#cam-tag'), nm = $('#camname'), mini = $('#cams .mini');
  order.forEach(n => { new Image().src = `assets/cams/${n}_t.jpg`; new Image().src = `assets/cams/${n}_a.jpg`; });
  let cur = -1;
  scenes.cams = p => {
    const k = seg(p, .14, 1); datum.style.opacity = 1 - seg(p, .12, .16); mini.style.opacity = seg(p, .1, .16);
    if (p < .13) { T.style.opacity = A.style.opacity = 0; tag.textContent = 'Placement check, straight down'; return; }
    const f = cl(k * order.length, 0, order.length - .001), i = Math.floor(f), s = f - i, n = order[i];
    if (i !== cur) { cur = i; T.src = `assets/cams/${n}_t.jpg`; A.src = `assets/cams/${n}_a.jpg`; const q = pos[n]; act.setAttribute('cx', q[0]); act.setAttribute('cy', q[1]); ray.setAttribute('x1', q[0]); ray.setAttribute('y1', q[1]); ray.setAttribute('x2', q[2]); ray.setAttribute('y2', q[3]); const o = D.orbits[n]; nm.textContent = `${n} · heading ${o[0]}° · tilt ${o[1]}° · ${o[2]} m`; }
    T.style.opacity = 1; const w = ease(seg(s, .3, .7)); A.style.opacity = 1; A.style.clipPath = `inset(0 0 0 ${100 - w * 100}%)`;
    tag.textContent = w > .5 ? 'Proposed' : 'Today';
  };
})();

/* ---------- 7 CHECKS ---------- */
(() => {
  const r = $$('#rejs .rej'), ok = $('#checks .ok'), n = $('#passn'), grid = $('#rejs');
  scenes.checks = p => {
    r.forEach((x, i) => { x.classList.toggle('show', p > .03 + i * .04); x.classList.toggle('hit', p > .26 + i * .07); });
    const t = seg(p, .7, .78); ok.style.opacity = t; grid.style.opacity = 1 - t; n.textContent = Math.round(17 * ease(seg(p, .72, .86)));
  };
})();

/* ---------- 8 AREAS ---------- */
(() => {
  const tr = $('#areas .track');
  scenes.areas = p => { const max = tr.scrollWidth - innerWidth + innerWidth * .05; tr.style.transform = `translateX(${-seg(p, .14, .96) * max}px)`; };
})();

/* ---------- 7a TRACE ---------- */
(() => {
  const fr = $('#trace-fr'), lay = $('.lay', fr), im = $$(':scope > img', fr), scan = $('.scan', fr), v = $('#trace-v'), r = $('#trace-r');
  const rows = [null,
    ['drone-020', [['shift', '0.0%'], ['scale', '+0.1%'], ['height', '+0.2%'], ['edge', '0.7%']], 'PASS', ''],
    ['plaza-010', [['shift', '1.6%'], ['scale', '+2.6%'], ['height', '+8.7%'], ['roof line', '+4.0%']], 'FAIL', 'height +8.7% against the model (limit ±6.0%)'],
    ['drone-200', [['shift', '12.4%'], ['confidence', '0.09'], ['roof line', '−14.9%'], ['edge', '3.9%']], 'FAIL', 'building not found; shifted 12.4% of building size (limit 8.0%)']];
  let cur = -1;
  scenes.trace = p => {
    const w = ease(seg(p, .22, .36)); lay.style.clipPath = `inset(0 ${100 - w * 100}% 0 0)`; scan.style.left = w * 100 + '%'; scan.style.opacity = w > 0 && w < 1 ? 1 : 0;
    im[1].style.opacity = seg(p, .48, .53); im[2].style.opacity = seg(p, .74, .79);
    const k = p < .36 ? 0 : p < .5 ? 1 : p < .76 ? 2 : 3;
    if (k !== cur) { cur = k; const d = rows[k]; v.className = 'verdict' + (d ? ' on ' + d[2].toLowerCase() : ''); v.textContent = d ? d[2] : ''; r.innerHTML = d ? `<b>${d[0]}</b>` + d[1].map(x => `<span>${x[0]} <i>${x[1]}</i></span>`).join('') + (d[3] ? `<em>${d[3]}</em>` : '') : '<span>magenta = the model · cyan = best fit found in the image</span>'; }
  };
})();

/* ---------- 8b REBUILD ---------- */
(() => {
  const im = $$('#rb-fr img'), tag = $('#rb-tag'), st = $$('#rb-steps span'), names = ['Model', 'AI video edit', 'Mask, one colour per surface', 'Rebuilt: model pixels, AI light'];
  scenes.rebuild = p => {
    const a = ease(seg(p, .16, .22)), b = ease(seg(p, .36, .42)), c = ease(seg(p, .56, .62));
    im[1].style.opacity = a; im[2].style.opacity = b * (1 - c) * .72; im[3].style.opacity = c;
    const pulse = p > .78 ? .5 + .5 * Math.sin(p * 90) : 0; im[2].style.opacity = Math.max(+im[2].style.opacity, pulse * .35);
    const k = c > .5 ? 3 : b > .5 ? 2 : a > .5 ? 1 : 0; tag.textContent = names[k]; st.forEach((s, i) => s.classList.toggle('on', i <= (p > .78 ? 4 : k)));
  };
})();

/* ---------- 12c NEIGHBOURS ---------- */
(() => {
  const svg = el('svg', { viewBox: '-470 -470 940 940' }, $('#nbsvg'));
  const col = { mall: '#B24A30', fcblock: '#B24A30', fcshed: '#B24A30', office: '#8CC0E8', retail: '#E0A63F', unit: '#9A8B4F', townhouse: '#C77B5A', house: '#8566B8', kiosk: '#7d8590' };
  const lab = { mall: 'Mall', office: 'Offices', retail: 'Shops', unit: 'Units', townhouse: 'Townhouses', house: 'Houses', kiosk: 'Small structures' };
  D.roads.forEach(r => el('path', { d: poly(r.p), class: 's', 'stroke-width': r.v === 'secondary' ? 3 : 1, opacity: .18 }, svg));
  el('path', { d: poly(D.site) + 'Z', fill: 'none', stroke: 'var(--gold)', 'stroke-width': 2.5, 'stroke-dasharray': '8 5' }, svg);
  const items = D.nb.map(b => {
    let A = 0, cx = 0, cy = 0; const f = b.fp; for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length], c = p[0] * q[1] - q[0] * p[1]; A += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; } A /= 2; cx /= 6 * A; cy /= 6 * A;
    return { b, cx, cy, A: Math.abs(A), d: Math.hypot(cx + 38, cy + 22) };
  }).sort((a, b) => a.d - b.d);
  items.forEach(o => {
    o.n = el('path', { d: poly(o.b.fp) + 'Z', fill: col[o.b.t] || '#888', 'fill-opacity': 0, stroke: 'currentColor', 'stroke-width': 1, opacity: 0 }, svg);
    const fs = cl(Math.sqrt(o.A) * .32, 5.5, 22); o.t = el('text', { x: o.cx, y: -o.cy + fs * .35, 'text-anchor': 'middle', 'font-size': fs, fill: 'currentColor', opacity: 0 }, svg); o.t.textContent = o.b.id;
  });
  $('#nb-n').textContent = D.nb.length;
  const cnt = {}; D.nb.forEach(b => { const k = b.t.startsWith('fc') ? 'mall' : b.t; cnt[k] = (cnt[k] || 0) + 1; });
  $('#nb-leg').innerHTML = Object.keys(lab).map(k => `<span><i style="background:${col[k]}"></i>${lab[k]} ${cnt[k] || 0}</span>`).join('');
  const wrap = $('#nbsvg'), img = $('#nb-img'), labs = $('#nb-labs'), li = $$('#nb-labs img'), N = items.length;
  scenes.nbmap = p => {
    li[1].style.opacity = ease(seg(p, .1, .14)); li[2].style.opacity = ease(seg(p, .21, .25));
    li.forEach((n, i) => n.style.transform = `scale(${1.1 - .1 * seg(p, i * .11, i * .11 + .14)})`);
    const m = ease(seg(p, .32, .38)); labs.style.opacity = 1 - m;
    const a = seg(p, .3, .44), c = seg(p, .42, .58);
    items.forEach((o, i) => { const t = seg(a, i / N * .8, i / N * .8 + .2); o.n.setAttribute('opacity', t); o.t.setAttribute('opacity', t * (1 - .55 * seg(p, .46, .58))); o.n.setAttribute('fill-opacity', .85 * seg(c, i / N * .7, i / N * .7 + .3)); });
    const x = ease(seg(p, .62, .7)); wrap.style.opacity = m * (1 - x); img.style.opacity = x; svg.style.transform = `scale(${lerp(1.5, 1, ease(seg(p, .3, .5)))})`;
  };
})();

/* ---------- 9 ASSETS ---------- */
(() => {
  const tri = $('#tri'), bar = $('#tribar');
  scenes.assets = p => { const t = ease(seg(p, .5, .85)), v = lerp(29.6, 13.8, t); tri.textContent = v.toFixed(1); bar.style.width = (v / 29.6 * 100) + '%'; };
})();

/* ---------- 11 FLIGHT ---------- */
(() => {
  const svg = el('svg', { viewBox: '-150 -70 290 190' }, $('#fmap'));
  el('path', { class: 'site', d: poly(D.site) + 'Z' }, svg);
  D.buildings.forEach(b => shape(b, svg, { class: 'b' }));
  const R = D.route, pt = p => [cl(p[1], -148, 138), cl(-p[2], -68, 118)];
  const d = 'M' + R.map(p => pt(p).join(' ')).join('L');
  el('path', { id: 'rt-bg', d }, svg); const rt = el('path', { id: 'rt', d }, svg), L = rt.getTotalLength(); rt.style.strokeDasharray = L;
  const halo = el('circle', { id: 'halo', r: 2 }, svg), dot = el('circle', { id: 'dot', r: 2 }, svg);
  const cum = [0]; for (let i = 1; i < R.length; i++) { const a = pt(R[i - 1]), b = pt(R[i]); cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const tot = cum[cum.length - 1], T = D.duration, NF = 156;
  const can = $('#fcan'), cx = can.getContext('2d'), imgs = []; let loaded = false, lastF = -1;
  const load = () => { if (loaded) return; loaded = true; for (let i = 0; i < NF; i++) { const im = new Image(); im.src = `assets/frames/${pad(i, 3)}.jpg`; im.onload = () => { if (i === lastF || lastF < 0) paint(i); }; imgs.push(im); } };
  const paint = i => { const im = imgs[i]; if (im && im.complete && im.naturalWidth) cx.drawImage(im, 0, 0, can.width, can.height); };
  const parts = { shops: 'Arrival and the shops', dome: 'The dome', gym: 'SkyFitness', promenade: 'Promenade', medical: 'Medical centre', aerial: 'Closing aerial' };
  scenes.flight = (p, near) => {
    if (near) load(); if (!loaded) return;
    const t = seg(p, .02, .98) * T; let i = 1; while (i < R.length - 1 && R[i][0] < t) i++;
    const a = R[i - 1], b = R[i], k = b[0] > a[0] ? cl((t - a[0]) / (b[0] - a[0])) : 0, len = (cum[i - 1] + (cum[i] - cum[i - 1]) * k) / tot * L, q = rt.getPointAtLength(len);
    rt.style.strokeDashoffset = L - len;[dot, halo].forEach(n => { n.setAttribute('cx', q.x); n.setAttribute('cy', q.y); });
    const f = Math.min(NF - 1, Math.round(t * 24 / 72)); if (f !== lastF) { lastF = f; paint(f); }
    let s = D.stops[0]; for (const x of D.stops) if (x.at <= t) s = x;
    $('#fstop').textContent = `Stop ${s.n} of ${D.stops.length}`; $('#fname').textContent = s.name; $('#fpart').textContent = parts[s.part] || s.part;
    $('#tc').textContent = Math.floor(t / 60) + ':' + pad(Math.floor(t % 60), 2);
  };
})();

/* ---------- 12 ATTEMPTS / mural ---------- */
(() => { const s = $$('#attempts .slide'); scenes.attempts = p => { const i = Math.min(3, Math.floor(p * 4)); s.forEach((x, k) => { x.classList.toggle('on', k === i); $('img', x).style.transform = `scale(${1.1 - .1 * seg(p, k / 4, (k + 1) / 4)})`; }); }; })();
(() => { const top = $('#mural-top'); scenes.mural = p => { const t = ease(seg(p, .3, .7)); top.style.clipPath = `inset(0 0 0 ${100 - t * 100}%)`; }; })();

/* ---------- 13 RENDER ---------- */
(() => {
  const lanes = $$('#lanes .lane'), fc = $('#fcount');
  scenes.render = p => {
    const dead = ease(seg(p, .08, .3)), go = seg(p, .38, .9);
    lanes.forEach((l, i) => { const b = $('b', l), to = +b.dataset.to; if (i === 0) { b.style.width = to * dead + '%'; $('[data-n]', l).textContent = Math.round(1145 * dead).toLocaleString() + (dead === 1 ? ' ✕' : ''); } else { const k = cl(go * (1.08 - i * .04) * 1.05); b.style.width = to * k + '%'; $('[data-pct]', l).textContent = Math.round(k * 100) + '%'; } });
    fc.textContent = Math.round(11190 * go).toLocaleString();
  };
})();

/* ---------- 14 LENS + gallery + lightbox ---------- */
(() => {
  const fr = $('#lens .frame'), top = $('.top', fr); let mx = null;
  fr.addEventListener('pointermove', e => { const r = fr.getBoundingClientRect(); mx = [e.clientX - r.left, e.clientY - r.top]; top.style.clipPath = `circle(${Math.max(120, r.width * .16)}px at ${mx[0]}px ${mx[1]}px)`; });
  fr.addEventListener('pointerleave', () => mx = null);
  scenes.lens = p => { if (mx) return; const g = ease(seg(p, .55, 1)); top.style.clipPath = `circle(${lerp(17, 160, g)}vmax at ${lerp(28, 60, seg(p, 0, .55))}% ${55 + 8 * Math.sin(p * 9)}%)`; };
  const names = ['ext01_plaza-030', 'ext02_plaza-300', 'ext05_plaza-010', 'ext07_drone-320', 'int01_gym_floor', 'int02_gym_out', 'int03_L1_cardio_row', 'int04_L1_sprint_track', 'int05_L1_lounge', 'int06_L1_yoga_1', 'int07_L1_yoga_2', 'int08_L1_void_edge', 'int09_med_lobby', 'int10_med_pharmacy', 'int11_med_dispensary', 'int19_med_consult', 'int21_nandos', 'int22_cafe', 'int23_mtn', 'int24_capitec', 'int26_dome'];
  const gal = $('#gal'), lb = $('#lb'), lf = $('.frame', lb);
  names.forEach(n => { const d = document.createElement('div'); d.className = 'frame reveal'; d.innerHTML = `<img loading="lazy" src="assets/stills/${n}_f.jpg" alt="${n.replace(/^(ext|int)\d+_/, '').replace(/[_-]/g, ' ')}">`; d.onclick = () => { $('#lb-r').src = `assets/stills/${n}_r.jpg`; $('#lb-f').src = `assets/stills/${n}_f.jpg`; lf.style.setProperty('--x', '50%'); lb.classList.add('on'); }; gal.append(d); });
  lf.addEventListener('pointermove', e => { const r = lf.getBoundingClientRect(); lf.style.setProperty('--x', cl((e.clientX - r.left) / r.width) * 100 + '%'); });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'BUTTON') lb.classList.remove('on'); });
  addEventListener('keydown', e => e.key === 'Escape' && lb.classList.remove('on'));
  const st = $('#strip'); for (let k = 0; k < 2; k++) for (let i = 0; i < 156; i += 5) { const im = new Image(); im.loading = 'lazy'; im.alt = ''; im.src = `assets/frames/${pad(i, 3)}.jpg`; st.append(im); }
})();

/* ---------- chrome: bands, rail, reveals, cursor ---------- */
const cols = [['#B24A30', '#E0A63F'], ['#14263F', '#8CC0E8'], ['#8566B8', '#F5F2EA'], ['#E0A63F', '#0D1016'], ['#2F6B4F', '#E0A63F'], ['#F5F2EA', '#B24A30']];
$$('.band').forEach(b => { for (let i = 0; i < 26; i++) { const c = cols[i % cols.length], d = document.createElement('i'); d.style.background = c[0]; d.style.setProperty('--c2', c[1]); d.style.transitionDelay = (i * .03) + 's'; b.append(d); } });
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .15 });
$$('.reveal,.band').forEach(e => io.observe(e));
const rail = $('#rail'), chapters = $$('[data-ch]');
chapters.forEach((c, i) => { c.id = c.id || 'ch' + i; const a = document.createElement('a'); a.href = '#' + c.id; a.textContent = pad(i + 1, 2) + ' ' + c.dataset.ch; rail.append(a); });
(() => { const xy = $('#xy'); $$('.map').forEach(m => { m.style.cursor = 'crosshair'; m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); xy.style.left = e.clientX + 'px'; xy.style.top = e.clientY + 'px'; xy.style.opacity = 1; xy.textContent = 'E ' + (601159.9 + ((e.clientX - r.left) / r.width - .5) * 300).toFixed(1) + '  N ' + (7121699.6 - ((e.clientY - r.top) / r.height - .5) * 220).toFixed(1); }); m.addEventListener('pointerleave', () => xy.style.opacity = 0); }); })();

/* ---------- main loop ---------- */
const list = $$('.scene').map(s => ({ s, fn: scenes[s.id], beats: $$('.beat', s).map(b => [b, +b.dataset.a, +b.dataset.b]) }));
const staged = $$('[data-stage]');
let lastY = -1, lastH = 0;
function frame() {
  const y = scrollY, vh = innerHeight;
  if (y !== lastY || vh !== lastH) {
    lastY = y; lastH = vh;
    for (const o of list) {
      const top = o.s.offsetTop, h = o.s.offsetHeight, p = cl((y - top) / (h - vh));
      const near = y > top - vh * 2 && y < top + h + vh;
      if (!near) continue;
      o.fn && o.fn(p, near);
      o.beats.forEach(([b, a, z]) => b.classList.toggle('on', p >= a && p < z && y > top - vh * .5 && y < top + h - vh * .5));
    }
    let stage = 'paper', mid = y + vh * .5;
    for (const s of staged) if (s.offsetTop <= mid) stage = s.dataset.stage;
    if (document.body.dataset.stage !== stage) document.body.dataset.stage = stage;
    let on = -1; chapters.forEach((c, i) => { if (c.offsetTop <= mid) on = i; });
    $$('a', rail).forEach((a, i) => a.classList.toggle('on', i === on)); rail.classList.toggle('hide', on < 0);
    const total = document.documentElement.scrollHeight - vh, g = cl(y / total);
    $('#bar').style.width = g * 100 + '%';
    const t = g * D.duration; $('#clock').textContent = Math.floor(t / 60) + ':' + pad(Math.floor(t % 60), 2) + ' / 7:46';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
