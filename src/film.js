// Every frame is a pure function of time: window.draw(t) -> Promise
const W = 1920, H = 1080, FPS = 60;
const BLUE = '#2E5CFF', LIGHT = '#EEF0F4', INK = '#05070D';
const cv = document.getElementById('c'), g = cv.getContext('2d');
const [WORD, MARK] = window.LOGO;

// ---------- helpers
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const P = (t, a, b, e = x => x) => e(cl((t - a) / (b - a)));
const out = x => 1 - (1 - x) ** 4;
const io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const back = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
const alpha = (a, f) => { g.save(); g.globalAlpha *= cl(a); f(); g.restore(); };
const white = a => `rgba(255,255,255,${a})`;
const bg = c => { g.fillStyle = c; g.fillRect(0, 0, W, H); };

// ---------- geometry
const subs = d => d.match(/M[^M]+/g);
const pathLen = d => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); return p.getTotalLength(); };
function nodes(d) {
  const r = []; let x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLHVC])([^MLHVCZ]*)/g)) {
    const n = (a.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (c === 'H') for (const v of n) r.push([x = v, y]);
    else if (c === 'V') for (const v of n) r.push([x, y = v]);
    else { const s = c === 'C' ? 6 : 2; for (let i = 0; i < n.length; i += s) r.push([x = n[i + s - 2], y = n[i + s - 1]]); }
  }
  return r;
}
const ws = subs(WORD);
// [letter, subpaths, x0, x1, stem x, stem width]
const LET = [['P', [1, 2], 211.2, 285.6, 211.19, 17.67], ['o', [3, 4], 295, 363.9, 295.04, 16.99], ['l', [0], 378.7, 395.7, 378.68, 16.99],
['y', [5], 405.8, 472.5, 0, 0], ['m', [6], 481.8, 586.5, 481.76, 16.99], ['a', [7, 8], 600.9, 664.6, 644.77, 16.99], ['r', [9], 678.8, 718, 678.81, 16.99],
['k', [10], 728.3, 793.8, 728.26, 16.92], ['e', [11, 12], 798.5, 863.8, 798.53, 17.13], ['t', [13], 868.5, 911, 880.54, 16.99]]
  .map(([ch, ix, x0, x1, sx, sw]) => ({ ch, x0, x1, sx, sw, parts: ix.map(i => ({ p: new Path2D(ws[i]), len: pathLen(ws[i]) })), p: new Path2D(ix.map(i => ws[i]).join('')), n: ix.flatMap(i => nodes(ws[i])) }));
const word = new Path2D(WORD), mark = new Path2D(MARK);
const ms = subs(MARK).map(d => ({ p: new Path2D(d), len: pathLen(d) }));
const WIN = [[[27.9043, 122.228], [120.966, 148.345], [120.966, 96.1133]], [[15.1738, 110.111], [108.217, 84], [15.1738, 57.8887]], [[27.9033, 45.7725], [120.966, 71.8877], [120.966, 19.6553]]];
const L = -.126, R = 136.267, CX = 68.07, CY = 84, TOP = -.33, BOT = 168.33, TLY = 37.95, BLY = 130.05;
const APEX = [-164.2, 84];

// sharp corner -> real corner, control point by control point
function outer(k, yl, yr = TOP) {
  const tl = [L, yl], bl = [L, 168 - yl], tr = [R, yr], br = [R, 168 - yr];
  const q = (c, x, y) => [lerp(c[0], x, k), lerp(c[1], y, k)];
  const p = new Path2D(), C = (c, a) => p.bezierCurveTo(...q(c, a[0], a[1]), ...q(c, a[2], a[3]), ...q(c, a[4], a[5]));
  p.moveTo(...q(br, 136.267, 152.495));
  C(br, [136.267, 159.76, 136.267, 163.392, 133.891, 165.192]); C(br, [131.516, 166.993, 128.019, 166.012, 121.024, 164.049]);
  p.lineTo(...q(bl, 8.632, 132.51)); C(bl, [4.418, 131.328, 2.311, 130.737, 1.092, 129.129]); C(bl, [-.126, 127.522, -.126, 125.333, -.126, 120.957]);
  p.lineTo(...q(tl, -.126, 47.043)); C(tl, [-.126, 42.667, -.126, 40.478, 1.092, 38.871]); C(tl, [2.311, 37.263, 4.418, 36.672, 8.632, 35.49]);
  p.lineTo(...q(tr, 121.024, 3.951)); C(tr, [128.019, 1.988, 131.516, 1.007, 133.891, 2.808]); C(tr, [136.267, 4.608, 136.267, 8.24, 136.267, 15.505]);
  p.closePath(); return p;
}
const tri = (w, k) => { const c = [0, 1].map(i => (w[0][i] + w[1][i] + w[2][i]) / 3); return w.map(v => [lerp(c[0], v[0], k), lerp(c[1], v[1], k)]); };

// camera: logo units -> px. z = px per unit, (cx,cy) = logo point at frame centre
let cam;
const setCam = (z, cx, cy) => cam = { z, cx, cy };
const S = (x, y) => [(x - cam.cx) * cam.z + W / 2, (y - cam.cy) * cam.z + H / 2];
const inCam = f => { g.save(); g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-cam.cx, -cam.cy); f(); g.restore(); };
const px = n => n / cam.z;

// ---------- drafting marks (screen space)
function line(a, b, { c = white(.5), w = 1.25, dash = null, k = 1, fade = 0 } = {}) {
  if (k <= 0) return;
  const e = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  g.save();
  if (fade) { const gr = g.createLinearGradient(...a, ...b); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(fade, c); gr.addColorStop(1 - fade, c); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; } else g.strokeStyle = c;
  g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(...a); g.lineTo(...e); g.stroke(); g.restore();
}
const guideH = (y, k, a = .62) => { const yy = S(0, y)[1], h = W / 2 * k; if (k > 0) line([W / 2 - h, yy], [W / 2 + h, yy], { c: white(a), dash: [3, 5], fade: .16 }); };
const node = ([x, y], s = 7, c = '#fff') => { g.fillStyle = c; g.fillRect(x - s / 2, y - s / 2, s, s); };
function label(txt, x, y, { a = 1, c = '#fff', size = 17, al = 'left', box = false } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.font = `500 ${size}px "JetBrains Mono"`; g.textAlign = al; g.textBaseline = 'middle';
  if (box) { const w = g.measureText(txt).width + 14, h = size + 9; g.fillStyle = BLUE; g.fillRect(al === 'center' ? x - w / 2 : x - 7, y - h / 2, w, h); c = '#fff'; }
  g.fillStyle = c; g.fillText(txt, x, y + 1); g.restore();
}
function cursor([x, y], { a = 1, s = 1 } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 8;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(9, 27); g.lineTo(13.2, 15.4); g.lineTo(25, 11.4); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore();
}
// keyed path: [[t,x,y],...], eased between stops
function along(t, ks) {
  if (t <= ks[0][0]) return ks[0].slice(1);
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const k = io((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])); return [lerp(ks[i - 1][1], ks[i][1], k), lerp(ks[i - 1][2], ks[i][2], k)]; }
  return ks.at(-1).slice(1);
}
const ring = ([x, y], k) => { if (k > 0 && k < 1) { g.save(); g.strokeStyle = white(1 - k); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 4 + 26 * out(k), 0, 7); g.stroke(); g.restore(); } };

// ---------- 3D frames
const cache = new Map();
async function img(shot, f) {
  const k = `${shot}_${String(f).padStart(4, '0')}`;
  if (!cache.has(k)) { const i = new Image(); i.src = `/frames3d/${k}.png`; try { await i.decode(); cache.set(k, i); } catch { cache.set(k, null); } if (cache.size > 6) cache.delete(cache.keys().next().value); }
  return cache.get(k);
}
const endBg = () => { const l = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1150); l.addColorStop(0, '#3563FF'); l.addColorStop(.45, '#2D58EE'); l.addColorStop(1, '#0F2A8A'); bg(l); };
const solidBg = () => { const l = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1000); l.addColorStop(0, '#0E1A4A'); l.addColorStop(1, '#04060F'); bg(l); };
async function shot(name, lt, n) {
  ({ blue: () => bg(BLUE), end: endBg, solid: solidBg }[name] || (() => bg('#000')))(); const i = await img(name, cl(Math.round(lt * FPS), 0, n - 1)); if (i) g.drawImage(i, 0, 0, W, H); else { bg('#200'); label('missing ' + name, 40, 40); } }

const lockup = (c1, c2, z = 1.2, dx = 0) => { setCam(z, 455.5 + dx, 84); inCam(() => { g.fillStyle = c1; g.fill(mark, 'evenodd'); g.fillStyle = c2; g.fill(word, 'evenodd'); }); };
const metal = (a, b, y0, y1) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };

// ================= SCENES =================
async function sIntro(t) {
  await shot('intro', t, 60);
  const a = P(t, .55, .75);
  if (a > 0) { const c = [W / 2, H / 2]; cursor(along(t, [[.55, W / 2 + 330, H / 2 + 240], [1, ...c]]), { a }); }
}

function sBuild(t) {
  bg('#000');
  setCam(lerp(2.45, 2.75, P(t, 1, 4, io)), CX, CY);
  const born = P(t, 1.02, 1.42, out), lean = P(t, 1.62, 2.08, io), zig = P(t, 2.2, 2.75, io), cut = P(t, 2.72, 3.18, out), rnd = P(t, 3.3, 3.7, io), end = P(t, 3.78, 3.98);
  const yl = lerp(TOP, TLY, lean), fade = 1 - end;
  // guides through the corners
  alpha(fade, () => {
    guideH(TOP, P(t, 1.35, 1.75, out)); guideH(BOT, P(t, 1.4, 1.8, out)); guideH(CY, P(t, 1.5, 1.9, out), .42);
    if (lean > 0) { guideH(yl, lean, .5); guideH(168 - yl, lean, .5); }
    // the two edges meet at one vanishing point
    const v = P(t, 1.95, 2.5, out);
    for (const s of [1, -1]) line(S(...APEX), S(230, CY - s * (230 - APEX[0]) * .2806), { c: white(.7), dash: [3, 5], k: v });
    if (v > .1) { const p = S(...APEX); g.save(); g.globalAlpha *= v; g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); g.arc(...p, 120, -Math.atan(.2806) * v, Math.atan(.2806) * v); g.stroke(); node(p, 7); label((31.4 * v).toFixed(1) + '°', p[0] + 134, p[1] - 14, { c: '#8FA8FF' }); g.restore(); }
  });
  // body
  inCam(() => {
    g.save(); g.translate(CX, CY); g.scale(born, born); g.translate(-CX, -CY);
    const p = outer(rnd, yl);
    WIN.forEach((w, i) => { const k = cl(cut * 1.35 - i * .17); if (k > 0) { const q = tri(w, k); p.moveTo(...q[0]); p.lineTo(...q[1]); p.lineTo(...q[2]); p.closePath(); } });
    g.fillStyle = `rgb(${lerp(13, 255, end)},${lerp(24, 255, end)},${lerp(74, 255, end)})`; g.fill(p, 'evenodd');
    g.strokeStyle = '#C9D5FF'; g.lineWidth = px(1.6); g.stroke(p); g.restore();
    // zigzag centre line, later swallowed by the strokes
    if (zig > 0 && cut < 1) { g.save(); g.globalAlpha = 1 - cut; g.strokeStyle = '#fff'; g.lineWidth = px(2); const z = [[L, 44], [R, 84], [L, 124]], len = 2 * Math.hypot(R - L, 40); g.setLineDash([len * zig, len]); g.beginPath(); z.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); g.restore(); }
  });
  // selection box
  const box = P(t, 1.05, 1.42, out), bA = 1 - P(t, 1.75, 2);
  if (box > 0) alpha(bA, () => { const m = 26 * box, [x0, y0] = S(CX + (L - CX) * box, CY + (TOP - CY) * box), [x1, y1] = S(CX + (R - CX) * box, CY + (BOT - CY) * box); g.strokeStyle = white(.7); g.lineWidth = 1.2; g.strokeRect(x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m); for (const q of [[x0 - m, y0 - m], [x1 + m, y0 - m], [x0 - m, y1 + m], [x1 + m, y1 + m]]) node(q, 8); label(`${(136.4 * box).toFixed(0)} × ${(168.7 * box).toFixed(0)}`, W / 2, y1 + m + 26, { al: 'center', box: true, size: 15 }); });
  alpha(fade, () => {
    if (lean > 0) for (const q of [[L, yl], [L, 168 - yl], [R, TOP], [R, BOT]]) node(S(...q), 8 * (1 - rnd));
    if (lean > 0 && t < 2.5) { const a = 1 - P(t, 2.3, 2.5), p = S(L, TOP), q = S(L, yl), x = p[0] - 24; alpha(a, () => { line([x, p[1]], [x, q[1]], { c: white(.8) }); line([x - 6, p[1]], [x + 6, p[1]], { c: white(.8) }); line([x - 6, q[1]], [x + 6, q[1]], { c: white(.8) }); label((38.3 * lean).toFixed(1), x - 14, (p[1] + q[1]) / 2, { al: 'right' }); }); }
    // window corners + stroke weight
    if (cut > .3) alpha((cut - .3) / .7 * (1 - P(t, 3.45, 3.7)), () => { WIN.forEach(w => tri(w, cut).forEach(q => node(S(...q), 6))); const a = S(120.966, 45), b = S(R, 45); line(a, b, { c: '#fff', w: 2 }); label('15.3', b[0] + 14, b[1], { box: true, size: 15 }); });
    // corner circles
    if (rnd > 0) alpha(Math.sin(Math.PI * cl(rnd * .9 + .1)) * .9 + .1, () => { for (const [x, y, r] of [[R - 11, 15.5, 11], [R - 11, 152.5, 11], [8.6, 46.6, 8.7], [8.6, 121.4, 8.7]]) { const p = S(x, y); g.strokeStyle = white(.65); g.setLineDash([3, 4]); g.beginPath(); g.arc(...p, r * cam.z * out(rnd), 0, 7); g.stroke(); g.setLineDash([]); } const p = S(R - 11, 15.5); line(p, [p[0] + 11 * cam.z * .7, p[1] - 11 * cam.z * .7], { c: '#fff' }); label('r 11', p[0] + 44, p[1] - 40); });
    const m = 26, k = [[1, W / 2, H / 2], [1.42, ...S(R, BOT).map(v => v + m)], [1.6, ...S(L, TOP)], [2.08, ...S(L, TLY)], [2.22, ...S(L, 44)], [2.48, ...S(R, 84)], [2.75, ...S(L, 124)], [3.1, ...S(R, 45)], [3.32, ...S(R, TOP)], [3.7, ...S(R - 6, 8)], [4, ...S(200, 150)]];
    cursor(along(t, k)); for (const b of [1.02, 1.62, 2.22, 2.75, 3.32]) ring(along(b, k), P(t, b, b + .3));
  });
}

async function sFlat(t) {
  const inv = t >= 5.5; bg(inv ? BLUE : LIGHT);
  const lt = (t - (inv ? 5.5 : 5)) * 2, z = lerp(2.75, 2.55, out(lt)) * (1 + .1 * (1 - out(cl(lt * 2))));
  setCam(z, CX, CY);
  inCam(() => { if (inv) g.fillStyle = '#fff'; else { const x = lerp(-140, 200, io(lt)); const l = g.createLinearGradient(x, 0, x + 150, 60); l.addColorStop(0, '#0A1C66'); l.addColorStop(.5, BLUE); l.addColorStop(1, '#0A1C66'); g.fillStyle = l; } g.fill(mark, 'evenodd'); });
}

const T0 = 6.5, STEP = .285;
function sWord(t) {
  bg('#000');
  const zoom = P(t, 6.02, 6.6, io);
  const trk = cl((t - T0) / STEP, 0, 9.5), i = Math.min(9, Math.floor(trk)), f = trk - i;
  const cxs = LET.map(l => (l.x0 + l.x1) / 2), tx = lerp(cxs[i], cxs[Math.min(9, i + 1)], f);
  setCam(lerp(2.6, 3.7, zoom), lerp(CX, 150, zoom) + Math.max(0, tx - 235) * .97 , lerp(CY, 90, zoom));
  // guides
  [[29.23, .1], [59.66, .16], [132.19, .22], [161.46, .28]].forEach(([y, d]) => guideH(y, P(t, 6.1 + d, 6.6 + d, out), .6));
  const v = P(t, 6.05, 6.5, out);
  for (const s of [1, -1]) line(S(...APEX), S(330, CY - s * (330 - APEX[0]) * .2806), { c: white(.55), dash: [3, 5], k: v });
  // outlined mark
  inCam(() => { g.strokeStyle = white(.75); g.lineWidth = px(1.5); g.stroke(mark); });
  let cur = null;
  LET.forEach((l, n) => {
    const t0 = T0 + n * STEP, k = P(t, t0, t0 + .42, io); if (k <= 0) return;
    const fill = P(t, t0 + .3, t0 + .5) * (1 - .8 * P(t, t0 + .75, t0 + 1.15)), old = P(t, t0 + .7, t0 + 1.1);
    inCam(() => {
      if (fill > 0) { g.save(); g.globalAlpha = fill; g.fillStyle = metal('#C8D3F5', '#1B2C78', 30, 150); g.fill(l.p, 'evenodd'); g.restore(); }
      g.strokeStyle = white(lerp(1, .5, old)); g.lineWidth = px(1.6);
      for (const s of l.parts) { g.setLineDash([s.len * k, s.len + 1]); g.stroke(s.p); }
      g.setLineDash([]);
    });
    alpha(1 - old, () => l.n.forEach((q, j) => { if (j / l.n.length < k) node(S(...q), 6); }));
    if (l.sw) { // measured stem width
      const a = P(t, t0 + .25, t0 + .5, out), top = n % 2, y = top ? 18 : 146, p = S(l.sx, y), q = S(l.sx + l.sw, y), [, e] = S(0, top ? 60 : 132);
      if (a > 0) alpha(a * lerp(1, .55, old), () => { line([p[0], e], [p[0], lerp(e, p[1], a)], { c: white(.6), dash: [3, 4] }); line([q[0], e], [q[0], lerp(e, q[1], a)], { c: white(.6), dash: [3, 4] }); label(String(Math.round(l.sw)), (p[0] + q[0]) / 2, p[1], { al: 'center', box: true, size: 15 }); });
    }
    if (k < 1) { const s = l.parts[0]; cur = S(...pt(l, k)); }
  });
  if (cur) cursor(cur); else if (t < T0) cursor(along(t, [[6.1, 1500, 860], [T0, ...S(...LET[0].n[0])]]), { a: P(t, 6.1, 6.25) });
}
const probes = LET.map(l => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); return p; });
LET.forEach((l, n) => probes[n].setAttribute('d', ws[[1, 3, 0, 5, 6, 7, 9, 10, 11, 13][n]]));
const pt = (l, k) => { const p = probes[LET.indexOf(l)], q = p.getPointAtLength(p.getTotalLength() * k); return [q.x, q.y]; };

function sLock(t) {
  if (t < 10.5) { bg('#000'); const k = P(t, 9.5, 9.95, out); alpha(k, () => lockup(t < 10 ? '#fff' : BLUE, '#fff', lerp(1.55, 1.2, k) - .03 * P(t, 10, 10.5))); }
  else { bg(LIGHT); lockup(BLUE, INK, 1.17 - .04 * P(t, 10.5, 11)); }
}

// ---------- phone
const ph = document.getElementById('phone'), el = id => document.getElementById(id);
const Q = 'Will 2027 be the best year yet?';
// stepped like the real chart: holds a whole-cent price, then jumps
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const STEPS = 76, PX = Array.from({ length: STEPS + 1 }, (_, i) => { const u = i / STEPS; return Math.round(cl(41 + 55 * io(cl(u * 1.04)) - 9 * Math.sin(u * 9) * (1 - u) + (rnd(i) - .5) * 13 * (rnd(i + 50) > .55 ? 1 : .15) * (1 - u * .7), 3, 97)); }); PX[STEPS] = 97;
const price = u => PX[Math.floor(cl(u) * STEPS)];
function sPhone(t) {
  bg('#000'); const lt = t - 12.5;
  const gr = g.createRadialGradient(W / 2, H * .6, 60, W / 2, H * .6, 1000); gr.addColorStop(0, 'rgba(46,92,255,.32)'); gr.addColorStop(1, 'rgba(46,92,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // rise, hold on the question and chart, then travel down to the buttons
  const u = P(lt, 0, .5, out), pan = P(lt, .62, 1.12, io), x = P(lt, 1.33, 1.5, y => y ** 3), z = 1.62 + .1 * pan + x * .7;
  ph.style.display = 'block';
  const r = Math.max(2, z); ph.style.zoom = r; // Chrome rasterizes 3D layers at 1x: lay out big, scale down, stay sharp
  ph.style.transform = `translateY(${(lerp(1000, 46, u) - 575 * pan - x * 420) / r}px) rotateX(${lerp(34, 5, u)}deg) rotateY(${lerp(-26, -11, u) + lt * 11}deg) rotateZ(${lerp(6, 1.6, u) - lt * 1.4}deg) scale(${z / r})`;
  ph.style.opacity = 1 - x;
  el('q').textContent = Q.slice(0, Math.round(Q.length * P(lt, .12, .46)));
  const k = P(lt, .22, 1.02), pc = price(k);
  el('pct').textContent = pc + '% chance'; const dv = pc - PX[0]; el('up').textContent = dv > 0 ? `▲ ${dv}%` : '';
  el('yes').innerHTML = `<i>Yes</i> ${pc}¢`; el('no').innerHTML = `<i>No</i> ${100 - pc}¢`;
  const pr = P(lt, 1.12, 1.18) - P(lt, 1.2, 1.3); el('yes').style.transform = `translateY(${3 * pr}px) scale(${1 - .05 * pr})`; el('yes').style.filter = `brightness(${1 + .55 * pr})`;
  const X = v => 16 + 306 * v, Y = v => 222 - v * 2.08; let d = `M${X(0)},${Y(PX[0])}`; const e = Math.floor(k * STEPS);
  for (let i = 1; i <= e; i++) d += `H${X(i / STEPS).toFixed(1)}V${Y(PX[i])}`;
  d += `H${X(k)}`; el('ln').setAttribute('d', d); for (const c of ['dot', 'halo']) { el(c).setAttribute('cx', X(k)); el(c).setAttribute('cy', Y(pc)); }
}

// ---------- montage
function sOutline(t) {
  bg(LIGHT); const lt = (t - 15) * 2; setCam(2.75 + .15 * lt, CX, CY);
  inCam(() => { for (let i = 9; i >= 0; i--) { const k = i ? P(lt, i * .05, .35 + i * .05, out) : 1; if (k <= 0) continue; g.save(); g.globalAlpha = (i ? .55 - i * .05 : 1) * k; g.strokeStyle = i ? BLUE : INK; g.lineWidth = px(i ? 1.4 : 3); const s = 1 + i * .13 * k; g.translate(CX, CY); g.scale(s, s); g.lineWidth /= s; g.translate(-CX, -CY); g.stroke(i ? ms[0].p : mark); g.restore(); } });
}
function sChart(t) { // a price chart that settles into the logo's zigzag
  const lt = t - 15.5; bg('#070B1C'); setCam(2.75, CX, CY);
  const m = P(lt, .4, .6, io), full = P(lt, .56, .64), k = P(lt, 0, .4, x => x), turn = back(P(lt, .62, .92));
  alpha(.5 * (1 - m), () => { for (let i = 0; i < 6; i++) { const y = 240 + i * 120; line([160, y], [1760, y], { c: white(.25), dash: [2, 7] }); label(100 - i * 20 + '%', 1782, y, { size: 16 }); } });
  const N = STEPS * 6, z = [[45, 60.6], [84, -60.6], [123, 60.6]].map(q => [q[0] - 84 + CX, q[1] + CY]), pts = [];
  for (let i = 0; i <= N * k; i++) {
    const u = i / N, a = [160 + 1600 * u, 840 - price(u) * 6], h = u * 2, s = Math.min(1, Math.floor(h)), b = S(lerp(z[s][0], z[s + 1][0], h - s), lerp(z[s][1], z[s + 1][1], h - s));
    pts.push([lerp(a[0], b[0], m), lerp(a[1], b[1], m)]);
  }
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = m < 1 ? '#3D94F6' : BLUE; g.lineWidth = lerp(5, 14 * cam.z, m); g.shadowColor = BLUE; g.shadowBlur = 40 * (1 - full); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.globalAlpha = 1 - full; g.stroke(); g.restore();
  if (m === 0 && pts.length) { const e = pts.at(-1); g.fillStyle = '#fff'; g.beginPath(); g.arc(...e, 9, 0, 7); g.fill(); label(Math.round(price(k)) + '%', e[0] + 22, e[1] - 26, { size: 26 }); }
  if (full > 0) alpha(full, () => { inCam(() => { g.translate(CX, CY); g.rotate(-Math.PI / 2 * (1 - turn)); g.translate(-CX, -CY); g.fillStyle = BLUE; g.fill(mark, 'evenodd'); }); });
}
function sIcon(t) {
  bg(LIGHT); const lt = (t - 16.5) * 2, s = back(P(lt, 0, .6)), z = 380 * lerp(.55, 1, s);
  g.save(); g.shadowColor = 'rgba(20,40,120,.35)'; g.shadowBlur = 70; g.shadowOffsetY = 34; const l = g.createLinearGradient(0, H / 2 - z / 2, 0, H / 2 + z / 2); l.addColorStop(0, '#4A8CFA'); l.addColorStop(1, '#2450F2'); g.fillStyle = l; g.beginPath(); g.roundRect(W / 2 - z / 2, H / 2 - z / 2, z, z, z * .225); g.fill(); g.restore();
  setCam(z / 268, CX, CY); inCam(() => { g.fillStyle = '#fff'; g.fill(mark, 'evenodd'); });
}
function sEnd(t) {
  endBg();
  // mark slides left out of the 3D pose while the name wipes in
  const k = P(t, 18, 18.5, io), z = lerp(2.6, 1.3, k), cx = lerp(CX, 455.5, k); setCam(z, cx, 84);
  inCam(() => { g.fillStyle = '#fff'; g.fill(mark, 'evenodd'); LET.forEach((l, n) => { const a = P(t, 18.16 + n * .025, 18.5 + n * .025, out); if (a > 0) { g.save(); g.globalAlpha = a; g.translate((1 - a) * 60, 0); g.fill(l.p, 'evenodd'); g.restore(); } }); });
  const b = P(t, 19.72, 19.95); if (b) { g.fillStyle = `rgba(0,0,0,${b})`; g.fillRect(0, 0, W, H); }
}

window.DUR = 20;
window.draw = async t => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; ph.style.display = 'none';
  if (t < 1) await sIntro(t); else if (t < 4) sBuild(t); else if (t < 5) await shot('chrome', t - 4, 60);
  else if (t < 6) await sFlat(t); else if (t < 9.5) sWord(t); else if (t < 11) sLock(t);
  else if (t < 12.5) await shot('through', t - 11, 90); else if (t < 14) sPhone(t);
  else if (t < 14.5) await shot('blue', t - 14, 30); else if (t < 15) await shot('solid', t - 14.5, 30);
  else if (t < 15.5) sOutline(t); else if (t < 16.5) sChart(t); else if (t < 17) sIcon(t);
  else if (t < 18) { await shot('end', t - 17, 60); setCam(2.6, CX, CY); alpha(P(t, 17.72, 18, io), () => inCam(() => { g.fillStyle = '#fff'; g.fill(mark, 'evenodd'); })); } else sEnd(t);
};
await Promise.all(['500 20px "JetBrains Mono"', '600 20px "Inter Variable"'].map(f => document.fonts.load(f)));
window.ready = true;
