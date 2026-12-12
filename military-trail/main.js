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

/* lot frame: x = depth behind the front lot line, z = across the lot (west is +z), metres */
const pathXZ = (pts, close) => 'M' + pts.map(q => q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join('L') + (close ? 'Z' : '');
function contours(G, levels) { // marching squares on the LiDAR ground grid; one path per level
  return levels.map(lv => { let d = ''; const y = G.y, P = (i, j) => [G.x0 + (i + .5) * G.cell, G.z0 + (j + .5) * G.cell];
    for (let i = 0; i < G.nx - 1; i++) for (let j = 0; j < G.nz - 1; j++) {
      const v = [y[i][j], y[i + 1][j], y[i + 1][j + 1], y[i][j + 1]], c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
      for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; if ((a < lv) !== (b < lv)) { const t = (lv - a) / (b - a), p = c[k], q = c[(k + 1) % 4]; pts.push(P(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); } }
      for (let k = 0; k + 1 < pts.length; k += 2) d += `M${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}L${pts[k + 1][0].toFixed(1)} ${pts[k + 1][1].toFixed(1)}`;
    } return [lv, d]; }).filter(x => x[1]);
}
const M = D.military;
const levels = []; for (let v = 0; v >= -25; v--) levels.push(v);
const CONT = contours(M.grid, levels);

/* ---------- 1: the ground draws itself, then the lot opens in Google's 3D ---------- */
(() => {
  const svg = $('#hero-svg'); svg.setAttribute('viewBox', '-120 -95 300 170');
  const g = el('g', {}, svg), draws = [];
  CONT.forEach(([lv, d], i) => { const n = el('path', { d, class: 'c', 'stroke-width': lv % 5 === 0 ? .32 : .14, opacity: lv % 5 === 0 ? .8 : .45 }, g); draws.push([drawable(n), i / CONT.length * .5, i / CONT.length * .5 + .45]); });
  M.outlines.forEach(o => { const n = el('path', { d: pathXZ(o.p, 1), class: 'c', 'stroke-width': .3 }, g); draws.push([drawable(n), .45, .75]); });
  const lot = el('path', { d: pathXZ(M.lot, 1), fill: 'none', stroke: 'var(--brick)', 'stroke-width': .7 }, g); draws.push([drawable(lot), .55, .95]);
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

/* ---------- ground section from the LiDAR lot profile ---------- */
function section(host, S, xr, yr, ex) {
  const W = 1000, sx = W / (xr[1] - xr[0]), sy = sx * ex, H = (yr[1] - yr[0]) * sy, X = x => (x - xr[0]) * sx, Y = y => (yr[1] - y) * sy;
  const svg = el('svg', { viewBox: `-60 -40 ${W + 120} ${H + 90}` }, host);
  const parts = [], counters = [], pr = S.profile;
  const ax = el('g', { opacity: .6 }, svg);
  for (let v = Math.ceil(yr[0] / 5) * 5; v <= yr[1] + 1e-6; v += 5) { el('line', { x1: 0, x2: W, y1: Y(v), y2: Y(v), stroke: 'currentColor', 'stroke-opacity': .18 }, ax); el('text', { x: -8, y: Y(v) + 3, 'text-anchor': 'end' }, ax).textContent = (v > 0 ? '+' : '') + v + ' m'; }
  for (let x = Math.ceil(xr[0] / 20) * 20; x <= xr[1]; x += 20) el('text', { x: X(x), y: H + 22, 'text-anchor': 'middle' }, ax).textContent = x + ' m';
  const pd = 'M' + pr.x.map((x, k) => X(x).toFixed(1) + ' ' + Y(pr.y[k]).toFixed(1)).join('L');
  const lab = el('text', { x: 0, y: -18, class: 'lbl' }, svg); lab.textContent = 'Ground along the lot, from the street · height ×' + ex;
  const area = el('path', { d: pd + `L${X(pr.x.at(-1))} ${H}L${X(pr.x[0])} ${H}Z`, fill: 'currentColor', opacity: 0 }, svg);
  const line = el('path', { d: pd, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }, svg), dl = drawable(line);
  parts.push(['d', dl, 0, .45]); parts.push(['f', area, .2, .5, .07]);
  const wall = el('rect', { x: X(95), y: 0, width: X(139) - X(95), height: H, fill: 'var(--accent)', opacity: 0 }, svg); parts.push(['f', wall, .5, .62, .12]);
  const bt = el('text', { x: X(96), y: H - 8, class: 'lbl', opacity: 0 }, svg); bt.textContent = 'ravine'; parts.push(['o', bt, .52, .6]);
  const b2 = el('text', { x: X(4), y: Y(-8), class: 'bigt', opacity: 0 }, svg); parts.push(['o', b2, .55, .65]); counters.push([b2, -pr.y.at(-1), .55, .8, 1, '−', ' m']);
  return { svg, set: t => { parts.forEach(([k, n, a, b, o]) => { const v = ease(seg(t, a, b)); if (k === 'd') n(v); else if (k === 'f') n.setAttribute('opacity', o * v); else n.setAttribute('opacity', v); }); counters.forEach(([n, to, a, b, f, s, u]) => n.textContent = s + (to * ease(seg(t, a, b))).toFixed(f) + u); } };
}

/* ---------- 2: the lot from above (long and narrow), then its ground from the street to the ravine ---------- */
(() => {
  const host = $('#lot-st'), xr = [-2, 156], sx = 1000 / (xr[1] - xr[0]), vx0 = xr[0] - 60 / sx, vw = 1120 / sx; // plan lines up with the section below
  const plan = el('svg', { class: 'plan', viewBox: `${vx0.toFixed(2)} -24 ${vw.toFixed(2)} 50` }, host), draws = [];
  const cid = 'lotclip'; el('path', { d: pathXZ(M.lot, 1) }, el('clipPath', { id: cid }, el('defs', {}, plan)));
  const cg = el('g', { 'clip-path': `url(#${cid})` }, plan);
  CONT.forEach(([lv, d], i) => { const n = el('path', { d, class: 'c', 'stroke-width': lv % 5 === 0 ? .35 : .15, opacity: lv % 5 === 0 ? .8 : .4 }, cg); draws.push([drawable(n), .1 + i / CONT.length * .2, .3 + i / CONT.length * .2]); });
  const lot = el('path', { d: pathXZ(M.lot, 1), fill: 'none', stroke: 'var(--brick)', 'stroke-width': .7 }, plan); draws.push([drawable(lot), 0, .25]);
  const t1 = el('text', { x: -8.6, y: 0, 'text-anchor': 'middle', transform: 'rotate(-90 -8.6 0)', opacity: 0 }, plan); t1.textContent = 'street';
  const t2 = el('text', { x: 75, y: 19.5, 'text-anchor': 'middle', opacity: 0 }, plan); t2.textContent = '26 m wide · 146 m deep';
  const S = section(host, M, xr, [-21, 1], 2.5);
  scenes.lot = p => { const a = seg(p, 0, .4); draws.forEach(([f, x, y]) => f(ease(seg(a, x, y)))); t1.setAttribute('opacity', seg(p, .05, .12)); t2.setAttribute('opacity', seg(p, .15, .25)); S.set(seg(p, .36, 1)); };
})();

/* ---------- 3: the by-law pages land on the desk; the lot's own exception last ---------- */
(() => {
  const ps = $$('#bylaw .paper'), rot = [-4, 3, -1], from = [[-40, 120], [60, 120], [0, 130]];
  scenes.rules = p => ps.forEach((im, i) => { const t = ease(seg(p, .04 + i * .22, .3 + i * .22)); im.style.opacity = cl(t * 3); im.style.transform = `translate(${lerp(from[i][0], 0, t)}vw,${lerp(from[i][1], 0, t)}vh) rotate(${lerp(rot[i] * 5, rot[i], t)}deg) scale(${lerp(1.2, 1, t)})`; });
})();

/* ---------- 4: the three options, one by one ---------- */
(() => { const f = $$('#opts .frame'); scenes.options = p => f.forEach((x, i) => { const t = ease(seg(p, .04 + i * .2, .2 + i * .2)); x.style.opacity = t; x.style.transform = `translateY(${(1 - t) * 30}px)`; }); })();

/* ---------- 5: Google's 3D street, the lot cut out, the building set in ---------- */
(() => { const im = $$('#into-fr img'); scenes.google3d = p => { im[1].style.opacity = ease(seg(p, .28, .4)); im[2].style.opacity = ease(seg(p, .58, .7)); im.forEach(n => n.style.transform = `scale(${1.06 - .06 * seg(p, 0, 1)})`); }; })();

/* ---------- 6: the sidewalk view ---------- */
(() => { const im = $('#sw-fr img'); scenes.sidewalk = p => im.style.transform = `scale(${1.12 - .12 * ease(seg(p, 0, .8))})`; })();

/* ---------- 7: leaves fill where the building would stand, in both street photos ---------- */
(() => {
  const V = [['#veg1', 97, .08, .42], ['#veg2', 95, .4, .74]].map(([id, to, a, b]) => [$('.lay2', $(id)), $('.pct', $(id)), to, a, b]);
  scenes.trees = p => V.forEach(([lay, pct, to, a, b]) => { const t = ease(seg(p, a, b)); lay.style.clipPath = `inset(${100 - t * 100}% 0 0 0)`; pct.textContent = Math.round(to * t) + '%'; });
})();

/* ---------- 8: no street view ---------- */
(() => { const fr = $('#ns-fr'), im = $('img', fr), st = $('#nsstamp'); scenes.nostreet = p => { st.classList.toggle('on', p > .3); im.style.filter = `grayscale(${seg(p, .3, .5) * .8}) brightness(${1 - seg(p, .3, .5) * .35})`; }; })();

/* ---------- 9: four camera spots on the lot, then the three options from one of them ---------- */
(() => {
  const svg = $('#spot-svg'), P = ([x, z]) => [z, -x], path = (pts, c) => 'M' + pts.map(q => P(q).map(v => v.toFixed(2)).join(' ')).join('L') + (c ? 'Z' : '');
  const g = el('g', {}, svg);
  M.outlines.forEach(o => el('path', { d: path(o.p, 1), fill: 'none', stroke: 'currentColor', 'stroke-width': .35, opacity: .45 }, g));
  el('path', { d: path(M.lot, 1), fill: 'none', stroke: 'var(--accent)', 'stroke-width': .8 }, g);
  // site.json cameras.aerialOrbits: heading = compass direction the camera faces, tilt from straight down, fov.
  // The lot's depth axis points to bearing 163.2 and +z (west) to 253.2. Distances: street_low 42 m; the others are fitted to each
  // option's buildings, so here they are drawn at one schematic distance.
  const T = [30, 5], R = Math.PI / 180, cams = [['Street', 178, 52, 42, 50], ['West', 123, 58, 0, 35], ['East', 213, 58, 0, 35], ['Ravine', 320, 55, 0, 35]];
  const W = cams.map(([n, h, tilt, dist, fov], i) => {
    const d = [Math.cos((h - 163.2) * R), Math.cos((h - 253.2) * R)], hd = dist ? dist * Math.sin(tilt * R) : 46, c = [T[0] - d[0] * hd, T[1] - d[1] * hd];
    const a = Math.atan2(d[1], d[0]), L = 30, ray = s => [c[0] + Math.cos(a + s) * L, c[1] + Math.sin(a + s) * L], hf = fov / 2 * R;
    const w = el('g', { opacity: 0 }, svg);
    el('path', { d: path([c, ray(-hf), ray(hf)], 1), fill: 'var(--accent)', 'fill-opacity': .3, stroke: 'var(--accent)', 'stroke-width': .5 }, w);
    el('circle', { cx: P(c)[0], cy: P(c)[1], r: 2.6, fill: 'var(--accent)' }, w);
    const lp = P([c[0] - d[0] * 8, c[1] - d[1] * 8]), t = el('text', { x: lp[0], y: lp[1] + 1.5, 'text-anchor': 'middle' }, w); t.textContent = n;
    return w;
  });
  const imgs = $$('#spot-imgs .frame');
  scenes.spots = p => {
    const hi = p > .42;
    W.forEach((w, i) => w.setAttribute('opacity', seg(p, .04 + i * .08, .1 + i * .08) * (hi && i !== 1 ? .3 : 1)));
    imgs.forEach((x, i) => { const t = ease(seg(p, .46 + i * .12, .56 + i * .12)); x.style.opacity = t; x.style.transform = `translateY(${(1 - t) * 20}px)`; });
  };
})();

/* ---------- 10: blurry 3D street, sharpened ---------- */
(() => { const fr = $('#sh-fr'), lay = $('.lay', fr), bar = $('.barx', fr), ims = $$('img', fr);
  scenes.sharpen = p => { const w = ease(seg(p, .3, .78)); lay.style.clipPath = `inset(0 ${100 - w * 100}% 0 0)`; bar.style.left = w * 100 + '%'; bar.style.opacity = w > 0 && w < 1 ? 1 : 0;
    const z = 1.5 - .1 * seg(p, 0, 1); ims.forEach(i => { i.style.transformOrigin = '50% 42%'; i.style.transform = `scale(${z})`; }); }; })();

/* ---------- 11: three slips, my model beside what the AI did ---------- */
(() => { const r = $$('#slipgrid .slip'); scenes.slips = p => r.forEach((x, i) => { x.classList.toggle('show', p > .04 + i * .22); $('.stamp', x).classList.toggle('on', p > .14 + i * .22); }); })();

/* ---------- 12: twelve pictures, three buildings by four views ---------- */
(() => {
  const host = $('#grid12'), cols = ['Street', 'West', 'East', 'Ravine'], rows = ['Two fourplexes', '33 apartments', '60 apartments'], fr = [];
  host.append(document.createElement('span')); cols.forEach(c => { const s = document.createElement('span'); s.className = 'colh'; s.textContent = c; host.append(s); });
  rows.forEach((r, i) => { const l = document.createElement('span'); l.className = 'lab'; l.textContent = r; host.append(l);
    cols.forEach((c, j) => { const d = document.createElement('div'); d.className = 'frame'; d.innerHTML = `<img src="assets/m_f${pad(i * 4 + j + 1, 2)}.jpg" alt="${r}, ${c.toLowerCase()} view"><span class="tagl">© Google</span>`; host.append(d); fr.push(d); }); });
  scenes.twelve = p => fr.forEach((x, k) => x.classList.toggle('on', p > .04 + k * .045));
})();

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
