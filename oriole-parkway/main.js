/* Scroll engine (the Johannesburg page's): every .scene is a tall section with a sticky .pin.
   Each frame computes its progress p (0..1) and hands it to scenes[id](p). One scene per script line. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = window.SR, NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (p, a, b) => cl((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const pad = (n, w) => String(n).padStart(w, '0');
const scenes = {};
function drawable(node) { const L = node.getTotalLength(); node.style.strokeDasharray = L; node.style.strokeDashoffset = L; return t => node.style.strokeDashoffset = L * (1 - cl(t)); }
/* lot frame: x = depth behind the front lot line, z = across the lot, metres */
const pathXZ = (pts, close) => 'M' + pts.map(q => q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join('L') + (close ? 'Z' : '');
const O = D.oriole;

/* ---------- 1: the block draws itself (roads, lots, houses), then the real street opens through it ---------- */
(() => {
  const svg = $('#hero-svg'); svg.setAttribute('viewBox', '-112 -70 236 133');
  const g = el('g', {}, svg), draws = [];
  O.roads.forEach((r, i) => { const n = el('path', { d: pathXZ(r.p), class: 'rd', 'stroke-width': 8 }, g); draws.push([drawable(n), 0, .35]); });
  O.parcels.forEach((q, i) => { const n = el('path', { d: pathXZ(q.p || q, 1), class: 'pc' }, g); draws.push([drawable(n), .15 + i * .02, .5 + i * .02]); });
  O.outlines.forEach((o, i) => { const n = el('path', { d: pathXZ(o.p, 1), class: 'bd' }, g); draws.push([drawable(n), .4 + i * .03, .7 + i * .03]); });
  const lot = el('path', { d: pathXZ(O.lot, 1), fill: 'none', stroke: 'var(--brick)', 'stroke-width': .8 }, g); draws.push([drawable(lot), .65, .95]);
  const still = $('#hero .still'), ttl = $('#hero .ttl'), end = $('#hero .end'), hint = $('#hero .hint');
  scenes.hero = p => {
    const d = seg(p, 0, .42); draws.forEach(([f, a, b]) => f(ease(seg(d, a, b))));
    const r = ease(seg(p, .4, .85)); still.style.clipPath = `circle(${r * 130}vmax at 50% 52%)`;
    g.style.opacity = 1 - seg(p, .6, .8);
    ttl.style.opacity = 1 - seg(p, .45, .62); ttl.style.transform = `translateY(${-seg(p, .4, .65) * 60}px)`;
    end.style.opacity = seg(p, .8, .92); hint.style.opacity = 1 - seg(p, 0, .06);
    still.firstElementChild.style.transform = `scale(${1.12 - .12 * seg(p, .4, 1)})`;
  };
})();

/* ---------- 2: model, in the photo, finished ---------- */
(() => { const f = $$('#steps3 .frame'); scenes.plan = p => f.forEach((x, i) => { const t = ease(seg(p, .04 + i * .2, .2 + i * .2)); x.style.opacity = t; x.style.transform = `translateY(${(1 - t) * 30}px)`; }); })();

/* ---------- 3: the model nudged into a Google Earth screenshot by hand: four guesses, then it stays ---------- */
(() => {
  const ov = $('#ge-fr .ov'), K = [[1.32, 9, -7, 4], [.82, -6, 4, -3], [1.14, 4, -3, 2], [.95, -2, 1, -1], [1, 0, 0, 0]]; // scale, x %, y %, deg
  scenes.byeye = p => { ov.style.opacity = seg(p, .06, .14); const t = seg(p, .1, .8) * (K.length - 1), i = Math.min(K.length - 2, Math.floor(t)), f = ease(t - i), a = K[i], b = K[i + 1];
    ov.style.transform = `translate(${lerp(a[1], b[1], f)}%,${lerp(a[2], b[2], f)}%) scale(${lerp(a[0], b[0], f)}) rotate(${lerp(a[3], b[3], f)}deg)`; };
})();

/* ---------- 4: the day-one pictures land ---------- */
(() => {
  const ps = $$('#d1 .paper'), rot = [4, -3], from = [[60, 120], [-40, 120]];
  scenes.convincing = p => ps.forEach((im, i) => { const t = ease(seg(p, .04 + i * .25, .34 + i * .25)); im.style.opacity = cl(t * 3); im.style.transform = `translate(${lerp(from[i][0], 0, t)}vw,${lerp(from[i][1], 0, t)}vh) rotate(${lerp(rot[i] * 5, rot[i], t)}deg) scale(${lerp(1.2, 1, t)})`; });
})();

/* ---------- 5: the outline of the building I designed appears on the AI's building ---------- */
(() => { const fr = $('#big-fr'), lay = $('.lay2', fr), tag = $('#bigtag'), ims = $$('img', fr);
  scenes.toobig = p => { const t = ease(seg(p, .28, .42)); lay.style.opacity = t; tag.style.opacity = t; const z = 1 + .35 * ease(seg(p, .5, .85)); ims.forEach(i => { i.style.transformOrigin = '42% 40%'; i.style.transform = `scale(${z})`; }); }; })();

/* ---------- 7: the ground. The guess first (read off Google's 3D), then the laser survey ---------- */
(() => {
  const host = $('#ground-st'), S = O, xr = [-2, 37], yr = [-1, 1.5], ex = 10;
  const W = 1000, sx = W / (xr[1] - xr[0]), sy = sx * ex, H = (yr[1] - yr[0]) * sy, X = x => (x - xr[0]) * sx, Y = y => (yr[1] - y) * sy;
  const svg = el('svg', { viewBox: `-60 -40 ${W + 120} ${H + 90}` }, host), parts = [], pr = S.profile;
  const ax = el('g', { opacity: .6 }, svg);
  for (let v = -1; v <= 1.5 + 1e-6; v += .5) { el('line', { x1: 0, x2: W, y1: Y(v), y2: Y(v), stroke: 'currentColor', 'stroke-opacity': .18 }, ax); el('text', { x: -8, y: Y(v) + 3, 'text-anchor': 'end' }, ax).textContent = (v > 0 ? '+' : '') + (+v.toFixed(1)) + ' m'; }
  for (let x = 0; x <= xr[1]; x += 5) el('text', { x: X(x), y: H + 22, 'text-anchor': 'middle' }, ax).textContent = x + ' m';
  const lab = el('text', { x: 0, y: -18, class: 'lbl' }, svg); lab.textContent = 'Ground along the lot, from the street · height ×' + ex;
  const pd = 'M' + pr.x.map((x, k) => X(x).toFixed(1) + ' ' + Y(pr.y[k]).toFixed(1)).join('L');
  const area = el('path', { d: pd + `L${X(pr.x.at(-1))} ${H}L${X(pr.x[0])} ${H}Z`, fill: 'currentColor', opacity: 0 }, svg);
  const line = el('path', { d: pd, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4 }, svg), dl = drawable(line);
  const x1 = pr.x.at(-1) + .5, tl = el('line', { x1: X(0), y1: Y(0), x2: X(x1), y2: Y(S.tileSlope * x1), stroke: 'var(--fail)', 'stroke-width': 2.4, 'stroke-dasharray': '8 6' }, svg);
  const cid = 'cg', cr = el('rect', { x: X(0) - 4, y: -40, height: H + 80, width: 0 }, el('clipPath', { id: cid }, el('defs', {}, svg)));
  tl.setAttribute('clip-path', `url(#${cid})`); parts.push(['w', [cr, X(x1) - X(0) + 12], .05, .35]);
  const tt = el('text', { x: X(2), y: Y(S.tileSlope * 2) - 14, style: 'fill:var(--fail)', opacity: 0 }, svg); tt.textContent = 'my guess, read off Google\'s 3D map'; parts.push(['o', tt, .2, .3]);
  parts.push(['d', dl, .42, .72]); parts.push(['f', area, .55, .75, .07]);
  const ll = el('text', { x: X(9), y: Y(pr.y[4]) + 22, opacity: 0 }, svg); ll.textContent = 'measured: government laser survey'; parts.push(['o', ll, .62, .72]);
  const gap = el('path', { d: 'M' + pr.x.map(x => X(x) + ' ' + Y(S.tileSlope * x)).join('L') + 'L' + pr.x.slice().reverse().map((x, k) => X(x) + ' ' + Y(pr.y[pr.x.length - 1 - k])).join('L') + 'Z', fill: 'var(--fail)', opacity: 0 }, svg); parts.push(['f', gap, .74, .88, .18]);
  scenes.ground = p => parts.forEach(([k, n, a, b, o]) => { const v = ease(seg(p, a, b)); if (k === 'd') n(v); else if (k === 'f') n.setAttribute('opacity', o * v); else if (k === 'w') n[0].setAttribute('width', n[1] * v); else n.setAttribute('opacity', v); });
})();

/* ---------- 8: 14 measured spots pull the camera to where the photo was taken; then the laser lines up ---------- */
(() => {
  const S = O.solve, fr = $('#solve-fr'), svg = $('svg', fr), g = el('g', {}, svg), rows = [];
  S.pts.forEach(q => { const l = el('line', { class: 'res' }, g), c = el('circle', { class: 'rp', r: 9 }, g), k = el('circle', { class: 'pick', cx: q.uv[0], cy: q.uv[1], r: 16, opacity: 0 }, g); rows.push([q, l, c, k]); });
  const cam = s => s.cam.split(',').map(Number), A = cam(S.initial), B = cam(S.solved), mini = $('#cammini svg'), P = ([x, z]) => [z, -x];
  el('path', { d: 'M' + O.lot.map(q => P(q).join(' ')).join('L') + 'Z', fill: '#8CC0E833', stroke: '#8CC0E8', 'stroke-width': .5 }, mini);
  const wedge = (c, col) => { const w = el('g', {}, mini), a = (c[3] - 74.96) * Math.PI / 180, h = 37.5 * Math.PI / 180, r = t => [c[0] + Math.cos(t) * 36, c[2] + Math.sin(t) * 36], p0 = P([c[0], c[2]]);
    el('path', { d: `M${p0}L${P(r(a - h))}L${P(r(a + h))}Z`, fill: col, opacity: .2 }, w); el('circle', { cx: p0[0], cy: p0[1], r: 1.3, fill: col }, w); return w; };
  const wA = wedge(A, '#FF5A3C'), wB = wedge(B, '#7CE0A0');
  const lid = $('#lidar-fr'), lay = $('.lay', lid);
  scenes.camera = p => {
    const k = ease(seg(p, .16, .5));
    rows.forEach(([q, l, c, pk], i) => { pk.setAttribute('opacity', seg(p, .02 + i * .008, .06 + i * .008)); const x = lerp(q.ri[0], q.re[0], k), y = lerp(q.ri[1], q.re[1], k), on = seg(p, .1, .14);
      l.setAttribute('x1', q.uv[0]); l.setAttribute('y1', q.uv[1]); l.setAttribute('x2', x); l.setAttribute('y2', y); l.setAttribute('opacity', on); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('opacity', on); });
    fr.classList.toggle('done', k > .98); wA.setAttribute('opacity', 1 - .7 * k); wB.setAttribute('opacity', k);
    const x = ease(seg(p, .62, .68)); lid.style.opacity = x; fr.style.opacity = 1 - x;
    lay.style.clipPath = `inset(0 0 0 ${100 - 100 * ease(seg(p, .7, .92))}%)`;
  };
})();

/* ---------- 9: the City's roof outlines slide onto Google's roofs ---------- */
(() => {
  const svg = $('#datum-fr svg'), s = 30.85, cx = 15.02, P = q => [800 + q[1] * s - 200, 800 - (q[0] - cx) * s - 200];
  const g = el('g', {}, svg); O.outlines.forEach(o => el('path', { class: 'ol', d: 'M' + o.p.map(q => P(q).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z' }, g));
  el('path', { class: 'lot', d: 'M' + O.lot.map(q => P(q).join(' ')).join('L') + 'Z' }, g);
  const dx = O.shift[1] * s, dy = -O.shift[0] * s;
  scenes.map = p => { const k = 1 - ease(seg(p, .35, .7)); g.setAttribute('transform', `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`); };
})();

/* ---------- 10: 15 street photos scored by how much of the building would be hidden; the best one ---------- */
(() => {
  const host = $('#bars'), mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const sh = O.shots.slice().sort((a, b) => a.hidden - b.hidden || b.chosen - a.chosen);
  const rows = sh.map(s => { const r = document.createElement('div'); r.className = 'row' + (s.chosen ? ' chosen' : ''); const [y, m] = s.date.split('-'); r.innerHTML = `<span>${mo[+m - 1]} ${y}</span><i><b></b></i><span>${s.hidden}%</span>`; host.insertBefore(r, $('.key', host)); return [r, s]; });
  const pick = $('#pick-fr');
  scenes.shot = p => { rows.forEach(([r, s], i) => { $('b', r).style.width = s.hidden * ease(seg(p, .04 + i * .02, .2 + i * .02)) + '%'; r.style.opacity = p > .4 && !s.chosen ? .3 : 1; });
    const x = ease(seg(p, .56, .64)); host.style.opacity = 1 - x; pick.style.opacity = x; $('img', pick).style.transform = `scale(${1.08 - .08 * seg(p, .56, 1)})`; };
})();

/* ---------- 11: my render in the photo, then the AI's blend ---------- */
(() => { const fr = $('#bl-fr'), lay = $('.lay', fr), bar = $('.barx', fr);
  scenes.blend = p => { const w = ease(seg(p, .3, .75)); lay.style.clipPath = `inset(0 ${100 - w * 100}% 0 0)`; bar.style.left = w * 100 + '%'; bar.style.opacity = w > 0 && w < 1 ? 1 : 0; }; })();

/* ---------- 12: every picture passes; the second look stops one ---------- */
(() => { const f = $$('#five .frame'), five = $('#five'), prov = $('#prov-fr'), st = $('#provstamp');
  scenes.review = p => { f.forEach((x, i) => { x.classList.toggle('show', p > .03 + i * .05); $('.ok', x).classList.toggle('on', p > .1 + i * .06); });
    const x = ease(seg(p, .5, .58)); five.style.opacity = 1 - x; prov.style.opacity = x; st.classList.toggle('on', p > .66); $('img', prov).style.transform = `scale(${1.08 - .08 * seg(p, .5, 1)})`; }; })();

/* ---------- 13: the four ---------- */
(() => { const f = $$('#four .frame'); scenes.final = p => f.forEach((x, i) => { const t = ease(seg(p, .04 + i * .14, .2 + i * .14)); x.style.opacity = t; x.style.transform = `translateY(${(1 - t) * 24}px)`; }); })();

/* ---------- chrome: bands, rail ---------- */
const bandCols = [['#B24A30', '#E0A63F'], ['#14263F', '#8CC0E8'], ['#8566B8', '#F5F2EA'], ['#E0A63F', '#0D1016'], ['#2F6B4F', '#E0A63F'], ['#F5F2EA', '#B24A30']];
$$('.band').forEach(b => { for (let i = 0; i < 26; i++) { const c = bandCols[i % bandCols.length], d = document.createElement('i'); d.style.background = c[0]; d.style.setProperty('--c2', c[1]); d.style.transitionDelay = (i * .03) + 's'; b.append(d); } });
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .15 });
$$('.reveal,.band').forEach(e => io.observe(e));
const rail = $('#rail'), chapters = $$('[data-ch]');
chapters.forEach((c, i) => { const a = document.createElement('a'); a.href = '#' + c.id; a.textContent = pad(i + 1, 2) + ' ' + c.dataset.ch; rail.append(a); });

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
      if (!(y > top - vh * 2 && y < top + h + vh)) continue;
      o.fn && o.fn(p);
      o.beats.forEach(([b, a, z]) => b.classList.toggle('on', p >= a && p < z && y > top - vh * .5 && y < top + h - vh * .5));
    }
    let stage = 'paper', mid = y + vh * .5;
    for (const s of staged) if (s.offsetTop <= mid) stage = s.dataset.stage;
    if (document.body.dataset.stage !== stage) document.body.dataset.stage = stage;
    let on = -1; chapters.forEach((c, i) => { if (c.offsetTop <= mid) on = i; });
    $$('a', rail).forEach((a, i) => a.classList.toggle('on', i === on)); rail.classList.toggle('hide', on < 0);
    $('#bar').style.width = cl(y / (document.documentElement.scrollHeight - vh)) * 100 + '%';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
