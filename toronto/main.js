/* Scroll engine (shared with the Johannesburg page): every .scene is a tall section with a sticky .pin.
   Each frame computes its progress p (0..1) and hands it to scenes[id](p). Scenes below are Toronto's. */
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

/* lot-frame helpers: x = depth behind the front lot line, z = across the lot (metres) */
const pathXZ = (pts, close) => 'M' + pts.map(q => q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join('L') + (close ? 'Z' : '');
function contours(G, levels) { // marching squares on the LiDAR ground grid; one path per level
  return levels.map(lv => { let d = ''; const y = G.y, P = (i, j) => [G.x0 + (i + .5) * G.cell, G.z0 + (j + .5) * G.cell];
    for (let i = 0; i < G.nx - 1; i++) for (let j = 0; j < G.nz - 1; j++) {
      const v = [y[i][j], y[i + 1][j], y[i + 1][j + 1], y[i][j + 1]], c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
      for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; if ((a < lv) !== (b < lv)) { const t = (lv - a) / (b - a), p = c[k], q = c[(k + 1) % 4]; pts.push(P(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); } }
      for (let k = 0; k + 1 < pts.length; k += 2) d += `M${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}L${pts[k + 1][0].toFixed(1)} ${pts[k + 1][1].toFixed(1)}`;
    } return [lv, d]; }).filter(x => x[1]);
}
const M = D.military, O = D.oriole;
const levels = []; for (let v = 0; v >= -25; v--) levels.push(v);
const CONT = contours(M.grid, levels);

/* ---------- HERO: the Military Trail ground draws itself, then the street view opens through it ---------- */
(() => {
  const svg = $('#hero-svg'); svg.setAttribute('viewBox', '-28 -52 190 104');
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

/* ---------- 1 LOTS: two plans, drawn from the parcel fabric, LiDAR and OpenStreetMap ---------- */
(() => {
  const st = $('#lots-st');
  const plan = (S, vb, withCont) => {
    const svg = el('svg', { viewBox: vb.join(' '), style: 'width:100%;height:auto;max-height:78vh' }, st), parts = [];
    const roads = el('g', { opacity: 0 }, svg); S.roads.forEach(r => el('path', { d: pathXZ(r.p), fill: 'none', stroke: 'currentColor', 'stroke-width': vb[2] / 30, 'stroke-linecap': 'round', opacity: .14 }, roads)); parts.push(['o', roads, 0, .2]);
    const par = el('g', { opacity: 0 }, svg); S.parcels.forEach(q => el('path', { d: pathXZ(q, 1), fill: 'none', stroke: 'currentColor', 'stroke-width': vb[2] / 900, 'stroke-dasharray': `${vb[2] / 160} ${vb[2] / 240}`, opacity: .55 }, par)); parts.push(['o', par, .1, .3]);
    if (withCont) CONT.forEach(([lv, d], i) => { const n = el('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': lv % 5 === 0 ? .32 : .14, opacity: lv % 5 === 0 ? .7 : .35 }, svg); parts.push(['d', drawable(n), .15 + i / CONT.length * .35, .4 + i / CONT.length * .35]); });
    const out = el('g', { opacity: 0 }, svg); S.outlines.forEach(o => el('path', { d: pathXZ(o.p, 1), fill: 'currentColor', 'fill-opacity': o.on ? 0 : .12, stroke: 'currentColor', 'stroke-width': vb[2] / 500 }, out)); parts.push(['o', out, .25, .5]);
    const lot = el('path', { d: pathXZ(S.lot, 1), fill: 'none', stroke: 'var(--accent)', 'stroke-width': vb[2] / 250 }, svg); parts.push(['d', drawable(lot), .5, .8]);
    const fill = el('path', { d: pathXZ(S.lot, 1), fill: 'var(--accent)', opacity: 0 }, svg); parts.push(['f', fill, .75, .9]);
    return { svg, set: t => parts.forEach(([k, n, a, b]) => { const v = ease(seg(t, a, b)); if (k === 'd') n(v); else if (k === 'f') n.setAttribute('opacity', .14 * v); else n.setAttribute('opacity', v); }) };
  };
  const A = plan(O, [-22, -16, 70, 32], false), B = plan(M, [-28, -50, 190, 100], true);
  scenes.lots = p => { A.set(seg(p, 0, .4)); B.set(seg(p, .52, .95)); const x = ease(seg(p, .44, .52)); A.svg.style.opacity = 1 - x; B.svg.style.opacity = x; };
})();

/* ---------- 2 DAY ONE ---------- */
(() => {
  const ps = $$('#papers .paper'), rot = [-5, 6, -2], from = [[-40, 120], [60, 120], [0, 130]];
  const q = $('#quote'), text = '“The dimensions are off… garbage in, garbage out.”';
  scenes.dayone = p => {
    ps.forEach((im, i) => { const t = ease(seg(p, i * .22, i * .22 + .22)); im.style.opacity = cl(t * 3); im.style.transform = `translate(${lerp(from[i][0], 0, t)}vw,${lerp(from[i][1], 0, t)}vh) rotate(${lerp(rot[i] * 5, rot[i], t)}deg) scale(${lerp(1.25, 1, t)})`; });
    q.textContent = text.slice(0, Math.round(seg(p, .74, .92) * text.length));
  };
})();

/* ---------- 3 SLOPE: ground sections from the LiDAR lot profile ---------- */
(() => {
  const st = $('#slope-st'), W = 1000;
  const section = (S, xr, yr, ex, kind) => {
    const sx = W / (xr[1] - xr[0]), sy = sx * ex, H = (yr[1] - yr[0]) * sy, X = x => (x - xr[0]) * sx, Y = y => (yr[1] - y) * sy;
    const svg = el('svg', { viewBox: `-60 -40 ${W + 120} ${H + 90}` }, st), parts = [], pr = S.profile;
    const ax = el('g', { opacity: .6 }, svg), step = kind === 'o' ? .5 : 5;
    for (let v = Math.ceil(yr[0] / step) * step; v <= yr[1] + 1e-6; v += step) { el('line', { x1: 0, x2: W, y1: Y(v), y2: Y(v), stroke: 'currentColor', 'stroke-opacity': .18 }, ax); el('text', { x: -8, y: Y(v) + 3, 'text-anchor': 'end' }, ax).textContent = (v > 0 ? '+' : '') + (+v.toFixed(1)) + ' m'; }
    for (let x = Math.ceil(xr[0] / (kind === 'o' ? 5 : 20)) * (kind === 'o' ? 5 : 20); x <= xr[1]; x += kind === 'o' ? 5 : 20) el('text', { x: X(x), y: H + 22, 'text-anchor': 'middle' }, ax).textContent = x + ' m';
    const pd = 'M' + pr.x.map((x, k) => X(x).toFixed(1) + ' ' + Y(pr.y[k]).toFixed(1)).join('L');
    const area = el('path', { d: pd + `L${X(pr.x.at(-1))} ${H}L${X(pr.x[0])} ${H}Z`, fill: 'currentColor', opacity: 0 }, svg); parts.push(['f', area, .1, .3, .07]);
    const line = el('path', { d: pd, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }, svg); parts.push(['d', drawable(line), 0, .35]);
    const lab = el('text', { x: 0, y: -18, class: 'lbl' }, svg); lab.textContent = (kind === 'o' ? 'Oriole Parkway' : 'Military Trail') + ' · laser ground along the lot · vertical ×' + ex;
    let counters = [];
    if (kind === 'o') {
      const x1 = pr.x.at(-1) + .5, tl = el('line', { x1: X(0), y1: Y(0), x2: X(x1), y2: Y(S.tileSlope * x1), stroke: 'var(--fail)', 'stroke-width': 2.2, 'stroke-dasharray': '8 6', opacity: 0 }, svg); parts.push(['o', tl, .35, .45]);
      const tt = el('text', { x: X(4), y: Y(S.tileSlope * 4) - 14, fill: 'var(--fail)', style: 'fill:var(--fail)', opacity: 0 }, svg); tt.textContent = 'slope read off the 3D mesh'; parts.push(['o', tt, .4, .5]);
      const gap = el('path', { d: 'M' + pr.x.map(x => X(x) + ' ' + Y(S.tileSlope * x)).join('L') + 'L' + pr.x.slice().reverse().map((x, k) => X(x) + ' ' + Y(pr.y[pr.x.length - 1 - k])).join('L') + 'Z', fill: 'var(--fail)', opacity: 0 }, svg); parts.push(['f', gap, .5, .7, .2]);
      const big = el('text', { x: X(33.6) + 10, y: Y(.7), class: 'bigt', opacity: 0 }, svg); parts.push(['o', big, .55, .65]); counters.push([big, 1.87, .55, .85, 2, '', ' m']);
    } else {
      const wall = el('rect', { x: X(95), y: 0, width: X(139) - X(95), height: H, fill: 'var(--accent)', opacity: 0 }, svg); parts.push(['f', wall, .4, .5, .1]);
      const bt = el('text', { x: X(96), y: 14, class: 'lbl', opacity: 0 }, svg); bt.textContent = 'valley wall'; parts.push(['o', bt, .42, .5]);
      const y95 = pr.y[pr.x.indexOf(95)], y139 = pr.y[pr.x.indexOf(139)];
      const b1 = el('text', { x: X(101), y: Y(-1.5), class: 'bigt', opacity: 0 }, svg); parts.push(['o', b1, .45, .55]); counters.push([b1, y95 - y139, .45, .65, 1, '−', ' m']);
      const b2 = el('text', { x: X(4), y: Y(-8), class: 'bigt', opacity: 0 }, svg); parts.push(['o', b2, .65, .75]); counters.push([b2, -pr.y.at(-1), .65, .9, 1, '−', ' m front to rear']);
    }
    return { svg, set: t => { parts.forEach(([k, n, a, b, o]) => { const v = ease(seg(t, a, b)); if (k === 'd') n(v); else if (k === 'f') n.setAttribute('opacity', o * v); else n.setAttribute('opacity', v); }); counters.forEach(([n, to, a, b, f, s, u]) => n.textContent = s + (to * ease(seg(t, a, b))).toFixed(f) + u); } };
  };
  const A = section(O, [-2, 37], [-1, 1.5], 10, 'o'), B = section(M, [-2, 156], [-21, 1], 2.5, 'm');
  scenes.slope = p => { A.set(seg(p, 0, .46)); B.set(seg(p, .52, 1)); const x = ease(seg(p, .47, .52)); A.svg.style.opacity = 1 - x; B.svg.style.opacity = x; };
})();

/* ---------- 4 CAMERA: 14 laser-measured points pull the camera into place ---------- */
(() => {
  const S = O.solve, fr = $('#solve-fr'), svg = $('svg', fr), g = el('g', {}, svg), rows = [];
  S.pts.forEach(q => { const l = el('line', { class: 'res' }, g), c = el('circle', { class: 'rp', r: 9 }, g), k = el('circle', { class: 'pick', cx: q.uv[0], cy: q.uv[1], r: 16, opacity: 0 }, g); rows.push([q, l, c, k]); });
  const cam = s => s.cam.split(',').map(Number), A = cam(S.initial), B = cam(S.solved), mini = $('#cammini svg'), P = ([x, z]) => [z, -x];
  el('path', { d: 'M' + O.lot.map(q => P(q).join(' ')).join('L') + 'Z', fill: '#8CC0E833', stroke: '#8CC0E8', 'stroke-width': .5 }, mini);
  const wedge = (c, col) => { const w = el('g', {}, mini), a = (c[3] - 74.96) * Math.PI / 180, h = 37.5 * Math.PI / 180, r = t => [c[0] + Math.cos(t) * 36, c[2] + Math.sin(t) * 36], p0 = P([c[0], c[2]]);
    el('path', { d: `M${p0}L${P(r(a - h))}L${P(r(a + h))}Z`, fill: col, opacity: .2 }, w); el('circle', { cx: p0[0], cy: p0[1], r: 1.3, fill: col }, w); return w; };
  const wA = wedge(A, '#FF5A3C'), wB = wedge(B, '#7CE0A0');
  const lid = $('#lidar-fr'), lay = $('.lay', lid), rms = $('#rms'), mv = $('#moved');
  scenes.camera = p => {
    const k = ease(seg(p, .14, .5)); let ss = 0;
    rows.forEach(([q, l, c, pk], i) => { pk.setAttribute('opacity', seg(p, .02 + i * .006, .06 + i * .006)); const x = lerp(q.ri[0], q.re[0], k), y = lerp(q.ri[1], q.re[1], k), on = seg(p, .06, .1);
      l.setAttribute('x1', q.uv[0]); l.setAttribute('y1', q.uv[1]); l.setAttribute('x2', x); l.setAttribute('y2', y); l.setAttribute('opacity', on); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('opacity', on); ss += (x - q.uv[0]) ** 2 + (y - q.uv[1]) ** 2; });
    fr.classList.toggle('done', k > .98); rms.textContent = Math.sqrt(ss / rows.length).toFixed(1) + ' px'; mv.textContent = (S.delta.position_m * k).toFixed(2) + ' m';
    wA.setAttribute('opacity', 1 - .7 * k); wB.setAttribute('opacity', k);
    const x = ease(seg(p, .62, .68)); lid.style.opacity = x; fr.style.opacity = 1 - x;
    lay.style.clipPath = `inset(0 0 0 ${100 - 100 * ease(seg(p, .7, .92))}%)`;
  };
})();

/* ---------- 5 DATUM: the roof outlines slide 1.25 m onto the tile roofs ---------- */
(() => {
  const svg = $('#datum-fr svg'), s = 30.85, cx = 15.02, P = q => [800 + q[1] * s - 200, 800 - (q[0] - cx) * s - 200];
  const g = el('g', {}, svg); O.outlines.forEach(o => el('path', { class: 'ol', d: 'M' + o.p.map(q => P(q).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z' }, g));
  el('path', { class: 'lot', d: 'M' + O.lot.map(q => P(q).join(' ')).join('L') + 'Z' }, g);
  const dx = O.shift[1] * s, dy = -O.shift[0] * s, mag = Math.hypot(O.shift[0], O.shift[1]), n = $('#dnum');
  scenes.datum = p => { const k = 1 - ease(seg(p, .2, .55)); g.setAttribute('transform', `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`); n.textContent = (mag * k).toFixed(2) + ' m'; };
})();

/* ---------- 6 SHOT: street views scored, then the trees win at Military Trail ---------- */
(() => {
  const host = $('#bars'), mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const rows = O.shots.map(s => { const r = document.createElement('div'); r.className = 'row'; const [y, m] = s.date.split('-'); r.innerHTML = `<span>${mo[+m - 1]} ${y}</span><i><b></b><u></u></i><span>${s.score.toFixed(1)}</span>`; host.insertBefore(r, $('.key', host)); return [r, s]; });
  const veg = $('#veg-fr'), m = $('.m', veg), pct = $('#vegpct'), stamp = $('#vegstamp');
  scenes.shot = p => {
    rows.forEach(([r, s], i) => { const t = ease(seg(p, .04 + i * .04, .24 + i * .04)); $('b', r).style.width = s.score * t + '%'; $('u', r).style.width = s.leaf * 100 * ease(seg(p, .14 + i * .04, .34 + i * .04)) + '%'; });
    const x = ease(seg(p, .45, .5)); host.style.opacity = 1 - x; veg.style.opacity = x;
    const t = ease(seg(p, .52, .78)); m.style.clipPath = `inset(${100 - t * 100}% 0 0 0)`; pct.textContent = Math.round(97 * t) + '%'; stamp.classList.toggle('on', p > .8);
  };
})();

/* ---------- 7 CHECKS: every gate ticks in, then the look review ---------- */
(() => {
  const G = [['Camera solve, 12 points', '22.2 px', '≈ 28 px', 'PASS'], ['Blind second picks', '0.03 m', '0.15 m', 'PASS'], ['Map shift, computed vs measured', '7 cm', '0.1 m', 'PASS'],
    ['Height on laser ground', '11.92 m', '12.0 m', 'PASS'], ['Drift: shift', '0.56 %', '2.5 %', 'PASS'], ['Drift: scale', '0.64 %', '3.5 %', 'PASS'], ['Drift: edges', '1.70 %', '2.0 %', 'PASS'],
    ['Look review', 'front yard invented', 'by eye', 'NOTE'], ['Look review', 'stone wall removed', 'by eye', 'NOTE']];
  const host = $('#gates'), rows = G.map(g => { const r = document.createElement('div'); r.className = 'g' + (g[3] === 'NOTE' ? ' bad' : ''); r.innerHTML = `<span>${g[0]}</span><span class="v">${g[1]}</span><span>${g[2]}</span><span class="p">${g[3]}</span>`; host.append(r); return r; });
  scenes.checks = p => rows.forEach((r, i) => r.classList.toggle('on', p > (i < 7 ? .04 + i * .07 : .66 + (i - 7) * .1)));
})();

/* ---------- 8 INTO THE SCAN ---------- */
(() => { const im = $$('#into-fr img'); scenes.into = p => { im[1].style.opacity = ease(seg(p, .2, .3)); im[2].style.opacity = ease(seg(p, .45, .55)); im[3].style.opacity = ease(seg(p, .7, .8)); im.forEach((n, i) => n.style.transform = `scale(${1.06 - .06 * seg(p, i * .25, i * .25 + .3)})`); }; })();

/* ---------- 9 LAYERS: the street composite fans apart, then closes on the finished view ---------- */
(() => {
  const L = $$('#fan .ly');
  scenes.layers = p => { const a = ease(seg(p, .06, .4)) * (1 - ease(seg(p, .68, .9)));
    L.forEach((l, i) => { l.style.zIndex = i; l.style.transform = `translate3d(${(i - 1.5) * 6 * a}%,${(1.5 - i) * 16 * a}%,${i * 40 * a}px) rotateX(${50 * a}deg) rotateZ(${-22 * a}deg)`; }); };
})();

/* ---------- 10 REJECTS ---------- */
(() => { const r = $$('#rejs .rej'); scenes.rejects = p => r.forEach((x, i) => { x.classList.toggle('show', p > .03 + i * .04); x.classList.toggle('hit', p > .26 + i * .07); }); })();

/* ---------- 11 BEFORE / AFTER: a wipe driven by scroll, two sites ---------- */
(() => {
  const fr = $('#ba-fr'), base = $(':scope > img', fr), top = $('.lay img', fr), lay = $('.lay', fr), bar = $('.barx', fr), l = $('#ba-l'), r = $('#ba-r');
  const sets = [['o_l_photo', 'o_l_final', 'Today', 'Proposed'], ['m_r_bldg', 'm_r_final', 'Model in the scan · © Google', 'Finished']]; let cur = -1;
  sets.forEach(s => s.slice(0, 2).forEach(n => { new Image().src = `assets/${n}.jpg`; }));
  scenes.ba = p => { const k = p < .5 ? 0 : 1; if (k !== cur) { cur = k; base.src = `assets/${sets[k][0]}.jpg`; top.src = `assets/${sets[k][1]}.jpg`; l.textContent = sets[k][2]; r.textContent = sets[k][3]; }
    const w = ease(k ? seg(p, .56, .92) : seg(p, .06, .42)); lay.style.clipPath = `inset(0 ${100 - w * 100}% 0 0)`; bar.style.left = w * 100 + '%'; bar.style.opacity = w > 0 && w < 1 ? 1 : 0; };
})();

/* ---------- 12 FINISHED: gallery with a filter ---------- */
(() => {
  const items = [['o_f1', 'o', 'Oriole Parkway · street'], ['o_f3', 'o', 'Oriole Parkway · aerial NW'], ['o_f4', 'o', 'Oriole Parkway · aerial SW'], ['o_f5', 'o', 'Oriole Parkway · aerial east']];
  const views = ['street side, low', 'west', 'east', 'ravine'];
  [['s1', 'Fourplexes'], ['s2a', '33 units'], ['s2b', '60 units']].forEach(([k, n], si) => views.forEach((w, j) => items.push(['m_f' + pad(si * 4 + j + 1, 2), k, n + ' · ' + w])));
  const gal = $('#gal'); items.forEach(([f, k, c]) => { const d = document.createElement('div'); d.className = 'frame reveal'; d.dataset.k = k; d.innerHTML = `<img loading="lazy" src="assets/${f}.jpg" alt="${c}"><figcaption>${c} · © Google</figcaption>`; gal.append(d); });
  const F = $$('#gal .frame');
  $$('#filt button').forEach(b => b.onclick = () => { $$('#filt button').forEach(x => x.classList.toggle('on', x === b)); F.forEach(f => { const on = b.dataset.f === 'all' || f.dataset.k === b.dataset.f; f.classList.toggle('out', !on); if (on) f.classList.add('in'); }); });
})();

/* ---------- 13 COST: one square per image-model generation ---------- */
(() => {
  const rows = $$('#costrows .row').map(r => { const i = $('i', r), n = +i.dataset.n, k = +i.dataset.k, sq = []; for (let q = 0; q < n; q++) { const b = document.createElement('b'); if (q >= n - k) b.className = 'k'; i.append(b); sq.push(b); } return [sq, $('.c', r)]; });
  scenes.cost = p => rows.forEach(([sq, c], ri) => { const t = seg(p, .05 + ri * .2, .35 + ri * .2); sq.forEach((b, q) => b.classList.toggle('on', t > q / sq.length)); const v = +c.dataset.c * ease(t); c.innerHTML = `${(Math.round(v * 100) / 100)} cr<br><small style="font-size:12px;opacity:.6">≈ US$${(+c.dataset.u * ease(t)).toFixed(2)}</small>`; });
})();

/* ---------- chrome: bands, rail, reveals (shared) ---------- */
const cols = [['#B24A30', '#E0A63F'], ['#14263F', '#8CC0E8'], ['#8566B8', '#F5F2EA'], ['#E0A63F', '#0D1016'], ['#2F6B4F', '#E0A63F'], ['#F5F2EA', '#B24A30']];
$$('.band').forEach(b => { for (let i = 0; i < 26; i++) { const c = cols[i % cols.length], d = document.createElement('i'); d.style.background = c[0]; d.style.setProperty('--c2', c[1]); d.style.transitionDelay = (i * .03) + 's'; b.append(d); } });
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .15 });
$$('.reveal,.band').forEach(e => io.observe(e));
const rail = $('#rail'), chapters = $$('[data-ch]');
chapters.forEach((c, i) => { c.id = c.id || 'ch' + i; const a = document.createElement('a'); a.href = '#' + c.id; a.textContent = pad(i + 1, 2) + ' ' + c.dataset.ch; rail.append(a); });

/* ---------- main loop (the Johannesburg engine; only its flight clock is left out) ---------- */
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
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
