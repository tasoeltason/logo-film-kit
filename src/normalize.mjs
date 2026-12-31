// node src/normalize.mjs raw.svg > src/logo.svg
// Rewrites every path with absolute M L C Z only (open subpaths get closed), which is all scene3d.py and film.js can read.
// Lossless for lines and quadratics; arcs become cubics (error < 0.03% of the radius).
import fs from 'fs';
const N = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }, r = n => +n.toFixed(4);
function tokens(d) {
  const o = []; let i = 0; const num = /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy, flag = /[\s,]*([01])/y;
  while (i < d.length) {
    const m = /[\s,]*([a-z])/iy; m.lastIndex = i; const c = m.exec(d); if (!c) break; i = m.lastIndex; let cmd = c[1], n = N[cmd.toUpperCase()];
    if (!n) { o.push([cmd]); continue; }
    for (;;) { const a = []; for (let k = 0; k < n; k++) { const re = cmd.toUpperCase() === 'A' && (k === 3 || k === 4) ? flag : num; re.lastIndex = i; const q = re.exec(d); if (!q) break; a.push(+q[1]); i = re.lastIndex; } if (a.length < n) break; o.push([cmd, ...a]); if (cmd === 'M') cmd = 'L'; if (cmd === 'm') cmd = 'l'; }
  }
  return o;
}
function arc(x1, y1, rx, ry, phi, fa, fs, x2, y2) {
  if (!rx || !ry) return [[x1, y1, x2, y2, x2, y2]];
  phi *= Math.PI / 180; const c = Math.cos(phi), s = Math.sin(phi), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, a = c * dx + s * dy, b = -s * dx + c * dy;
  rx = Math.abs(rx); ry = Math.abs(ry); const l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const k = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a)));
  const u = k * rx * b / ry, v = -k * ry * a / rx, cx = c * u - s * v + (x1 + x2) / 2, cy = s * u + c * v + (y1 + y2) / 2;
  const t1 = Math.atan2((b - v) / ry, (a - u) / rx); let dt = Math.atan2((-b - v) / ry, (-a - u) / rx) - t1; if (fs && dt < 0) dt += 2 * Math.PI; if (!fs && dt > 0) dt -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(dt) / (Math.PI / 4) - 1e-9), h = dt / n, q = 4 / 3 * Math.tan(h / 4), P = (X, Y) => [cx + c * rx * X - s * ry * Y, cy + s * rx * X + c * ry * Y], o = [];
  for (let i = 0; i < n; i++) { const A = t1 + i * h, B = A + h; o.push([...P(Math.cos(A) - q * Math.sin(A), Math.sin(A) + q * Math.cos(A)), ...P(Math.cos(B) + q * Math.sin(B), Math.sin(B) - q * Math.cos(B)), ...(i === n - 1 ? [x2, y2] : P(Math.cos(B), Math.sin(B)))]); }
  return o;
}
export function normalize(d) {
  let open = false, x = 0, y = 0, sx = 0, sy = 0, px, py, last = '', out = '';
  const C = a => { out += 'C' + a.map(r).join(' '); x = a[4]; y = a[5]; };
  for (const [c, ...a] of tokens(d)) {
    const U = c.toUpperCase(), rel = c !== U, X = i => a[i] + (rel ? x : 0), Y = i => a[i] + (rel ? y : 0);
    if (U === 'M') { if (open) out += 'Z'; open = true; sx = x = X(0); sy = y = a[1] + (rel ? y : 0); out += `M${r(x)} ${r(y)}`; }
    else if (U === 'Z') { open = false; out += 'Z'; x = sx; y = sy; }
    else if (U === 'L' || U === 'H' || U === 'V') { const nx = U === 'V' ? x : X(0), ny = U === 'H' ? y : U === 'V' ? Y(0) : Y(1); x = nx; y = ny; out += `L${r(x)} ${r(y)}`; }
    else if (U === 'C') { const b = [X(0), Y(1), X(2), Y(3), X(4), Y(5)]; [px, py] = [b[2], b[3]]; C(b); }
    else if (U === 'S') { const h = 'CS'.includes(last) && last ? [2 * x - px, 2 * y - py] : [x, y], b = [...h, X(0), Y(1), X(2), Y(3)]; [px, py] = [b[2], b[3]]; C(b); }
    else if (U === 'Q' || U === 'T') {
      const q = U === 'Q' ? [X(0), Y(1)] : 'QT'.includes(last) && last ? [2 * x - px, 2 * y - py] : [x, y], e = U === 'Q' ? [X(2), Y(3)] : [X(0), Y(1)];
      [px, py] = q; C([x + 2 / 3 * (q[0] - x), y + 2 / 3 * (q[1] - y), e[0] + 2 / 3 * (q[0] - e[0]), e[1] + 2 / 3 * (q[1] - e[1]), ...e]);
    }
    else if (U === 'A') arc(x, y, a[0], a[1], a[2], a[3], a[4], X(5), Y(6)).forEach(C);
    last = U;
  }
  return open ? out + 'Z' : out;
}
if (process.argv[2]) console.log(fs.readFileSync(process.argv[2], 'utf8').replace(/ d="([^"]+)"/g, (_, d) => ` d="${normalize(d)}"`));
