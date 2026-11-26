/* Wireframe primitives.
   Every shape returns a flat Float32Array of [x,y,z, x,y,z, ...] positions and
   a `.lines` Uint32Array of index pairs. The hologram is drawn as a plotted
   line drawing, so the shapes describe the edges of a surface (rings and rails)
   rather than a cloud of dots. Tiny per-vertex jitter keeps the strokes from
   looking machine-perfect. Shapes are built around the origin; use the
   transforms to place them. */

const TAU = Math.PI * 2;

export function rnd(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const count = (buf) => buf.length / 3;

/* ---------------- wire helpers ---------------- */

/* connect a nu x nv sheet of vertices into rings (u) and rails (v) */
function wire(pts, nu, nv, { loopU = true, loopV = false } = {}) {
  const idx = [];
  for (let j = 0; j < nv; j++) {
    const s = j * nu;
    const segs = loopU ? nu : nu - 1;
    for (let i = 0; i < segs; i++) idx.push(s + i, s + ((i + 1) % nu));
  }
  for (let i = 0; i < nu; i++) {
    const segs = loopV ? nv : nv - 1;
    for (let j = 0; j < segs; j++) idx.push(j * nu + i, ((j + 1) % nv) * nu + i);
  }
  pts.lines = new Uint32Array(idx);
  return pts;
}

/* connect vertices in order — a single plotted stroke */
function chain(pts) {
  const n = pts.length / 3;
  const idx = new Uint32Array(Math.max(0, n - 1) * 2);
  for (let i = 0; i < n - 1; i++) { idx[i * 2] = i; idx[i * 2 + 1] = i + 1; }
  pts.lines = idx;
  return pts;
}

/* the point count a shape used to ask for now sets the wire resolution */
function res(n, { min = 6, max = 40 } = {}) {
  const s = Math.sqrt(Math.max(60, n));
  return {
    nu: Math.max(min, Math.min(max, Math.round(s * 0.8))),
    nv: Math.max(2, Math.min(24, Math.round(s * 0.5))),
  };
}

function grid(nu, nv, fn, { loopU = true, loopV = false, jitter = 0.0016, seed = 1 } = {}) {
  const rand = rnd(seed);
  const pts = new Float32Array(nu * nv * 3);
  for (let j = 0; j < nv; j++) {
    const v = loopV ? j / nv : (nv > 1 ? j / (nv - 1) : 0.5);
    for (let i = 0; i < nu; i++) {
      const p = fn(i / nu, v);
      const o = (j * nu + i) * 3;
      pts[o] = p[0] + (rand() - 0.5) * jitter;
      pts[o + 1] = p[1] + (rand() - 0.5) * jitter;
      pts[o + 2] = p[2] + (rand() - 0.5) * jitter;
    }
  }
  return wire(pts, nu, nv, { loopU, loopV });
}

/* a surface of revolution through a profile of [rx, y, rz?] rings */
function lathe(prof, { nu = 20, seed = 1, closed = false, jitter = 0.0016 } = {}) {
  const nv = prof.length;
  const rand = rnd(seed);
  const pts = new Float32Array(nu * nv * 3);
  for (let j = 0; j < nv; j++) {
    const [rx, y, rz = rx] = prof[j];
    for (let i = 0; i < nu; i++) {
      const a = (i / nu) * TAU;
      const o = (j * nu + i) * 3;
      pts[o] = Math.cos(a) * rx + (rand() - 0.5) * jitter;
      pts[o + 1] = y + (rand() - 0.5) * jitter;
      pts[o + 2] = Math.sin(a) * rz + (rand() - 0.5) * jitter;
    }
  }
  return wire(pts, nu, nv, { loopU: true, loopV: closed });
}

/* ---------------- primitives ---------------- */

export function cylinder({ r = 1, r2 = r, h = 2, n = 900, caps = true, seed = 1 } = {}) {
  const { nu, nv } = res(n);
  return grid(nu, nv, (u, v) => {
    const rr = r + (r2 - r) * v;
    const a = u * TAU;
    return [Math.cos(a) * rr, v * h - h / 2, Math.sin(a) * rr];
  }, { loopU: true, loopV: false, seed });
}

export function tube({ rOut = 1, rIn = 0.7, h = 1, n = 900, seed = 2 } = {}) {
  const { nu, nv } = res(n);
  const rows = Math.max(3, Math.round(nv * 0.7));
  const prof = [];
  for (let j = 0; j < rows; j++) prof.push([rOut, -h / 2 + (j / (rows - 1)) * h]);
  for (let j = rows - 1; j >= 0; j--) prof.push([rIn, -h / 2 + (j / (rows - 1)) * h]);
  return lathe(prof, { nu, seed, closed: true });
}

export function disc({ r = 1, n = 700, seed = 3 } = {}) {
  const nu = Math.min(16, res(n).nu);
  const nv = 5;
  return grid(nu, nv, (u, v) => {
    const rr = Math.max(0.04, v) * r;
    const a = u * TAU;
    return [Math.cos(a) * rr, 0, Math.sin(a) * rr];
  }, { loopU: true, loopV: false, seed });
}

export function annulus({ rOut = 1, rIn = 0.6, n = 600, seed = 4 } = {}) {
  const nu = Math.min(22, res(n).nu);
  // a painted band reads as two edge rings plus one guide, not a stack of them
  const nv = 3;
  return grid(nu, nv, (u, v) => {
    const rr = rIn + (rOut - rIn) * v;
    const a = u * TAU;
    return [Math.cos(a) * rr, 0, Math.sin(a) * rr];
  }, { loopU: true, loopV: false, seed });
}

export function sphere({ r = 1, n = 900, seed = 5, sx = 1, sy = 1, sz = 1 } = {}) {
  const { nu, nv } = res(n);
  const rows = Math.max(4, nv);
  return grid(nu, rows, (u, v) => {
    const th = (v - 0.5) * Math.PI * 0.98;
    const cr = Math.cos(th);
    const a = u * TAU;
    return [r * sx * cr * Math.cos(a), r * sy * Math.sin(th), r * sz * cr * Math.sin(a)];
  }, { loopU: true, loopV: false, seed });
}

export function box({ w = 1, h = 1, d = 1, n = 800, seed = 6 } = {}) {
  const rand = rnd(seed);
  const k = Math.max(2, Math.round(Math.sqrt(Math.max(60, n)) * 0.14));
  const c = [
    [-w / 2, -h / 2, -d / 2], [w / 2, -h / 2, -d / 2], [w / 2, h / 2, -d / 2], [-w / 2, h / 2, -d / 2],
    [-w / 2, -h / 2, d / 2], [w / 2, -h / 2, d / 2], [w / 2, h / 2, d / 2], [-w / 2, h / 2, d / 2],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const out = [];
  const idx = [];
  for (const [a, b] of edges) {
    const base = out.length / 3;
    for (let i = 0; i <= k; i++) {
      const t = i / k;
      for (let j = 0; j < 3; j++) {
        out.push(c[a][j] + (c[b][j] - c[a][j]) * t + (rand() - 0.5) * 0.0022);
      }
    }
    for (let i = 0; i < k; i++) idx.push(base + i, base + i + 1);
  }
  const buf = new Float32Array(out);
  buf.lines = new Uint32Array(idx);
  return buf;
}

export function torus({ R = 1, r = 0.2, n = 900, seed = 7 } = {}) {
  const { nu, nv } = res(n);
  const rows = Math.max(6, Math.round(nv * 0.82));
  return grid(nu, rows, (u, v) => {
    const a = u * TAU, b = v * TAU;
    const rr = R + r * Math.cos(b);
    return [rr * Math.cos(a), r * Math.sin(b), rr * Math.sin(a)];
  }, { loopU: true, loopV: true, seed });
}

export function helix({ R = 1, r = 0.06, turns = 2, h = 2, n = 700, seed = 8 } = {}) {
  const rand = rnd(seed);
  const steps = Math.max(24, Math.round(Math.sqrt(Math.max(60, n)) * 4));
  const pts = new Float32Array(steps * 3);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const a = t * TAU * turns;
    pts[i * 3] = Math.cos(a) * R + (rand() - 0.5) * r;
    pts[i * 3 + 1] = t * h - h / 2 + (rand() - 0.5) * r * 0.4;
    pts[i * 3 + 2] = Math.sin(a) * R + (rand() - 0.5) * r;
  }
  return chain(pts);
}

export const cone = (o = {}) => cylinder({ ...o, r2: 0 });

/* ---------------- transforms ---------------- */

export function rotX(buf, a) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < buf.length; i += 3) {
    const y = buf[i + 1], z = buf[i + 2];
    buf[i + 1] = y * c - z * s; buf[i + 2] = y * s + z * c;
  }
  return buf;
}
export function rotY(buf, a) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < buf.length; i += 3) {
    const x = buf[i], z = buf[i + 2];
    buf[i] = x * c + z * s; buf[i + 2] = -x * s + z * c;
  }
  return buf;
}
export function rotZ(buf, a) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < buf.length; i += 3) {
    const x = buf[i], y = buf[i + 1];
    buf[i] = x * c - y * s; buf[i + 1] = x * s + y * c;
  }
  return buf;
}
export function scale(buf, sx, sy = sx, sz = sx) {
  for (let i = 0; i < buf.length; i += 3) { buf[i] *= sx; buf[i + 1] *= sy; buf[i + 2] *= sz; }
  return buf;
}
export function move(buf, x, y, z) {
  for (let i = 0; i < buf.length; i += 3) { buf[i] += x; buf[i + 1] += y; buf[i + 2] += z; }
  return buf;
}

/** join wire grids, remapping every edge onto the merged vertex list */
export function merge(...bufs) {
  const flat = bufs.flat(Infinity);
  let len = 0, edges = 0;
  for (const b of flat) { len += b.length; if (b.lines) edges += b.lines.length; }
  const out = new Float32Array(len);
  const idx = new Uint32Array(edges);
  let o = 0, e = 0, vOff = 0;
  for (const b of flat) {
    out.set(b, o);
    if (b.lines) {
      for (let i = 0; i < b.lines.length; i++) idx[e + i] = b.lines[i] + vOff;
      e += b.lines.length;
    }
    o += b.length; vOff += b.length / 3;
  }
  if (edges) out.lines = idx;
  return out;
}

/** build a shape along Y, then lay it along X so it points right */
export const alongX = (buf) => rotZ(buf, -Math.PI / 2);
/** lay a shape along Z */
export const alongZ = (buf) => rotX(buf, Math.PI / 2);

/** centroid of a cloud */
export function centroid(buf) {
  let x = 0, y = 0, z = 0;
  const n = buf.length / 3;
  for (let i = 0; i < buf.length; i += 3) { x += buf[i]; y += buf[i + 1]; z += buf[i + 2]; }
  return { x: x / n, y: y / n, z: z / n };
}

/* ---------------- figures & details ---------------- */

/** a tapered cylinder running from point a to point b (arrays of 3 numbers) */
export function segment(a, b, { r1 = 0.1, r2 = r1, n = 320, caps = true, seed = 9 } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1e-6;
  const buf = cylinder({ r: r1, r2, h: len, n, caps, seed });
  const flat = Math.hypot(dx, dy) || 1e-6;
  rotX(buf, Math.atan2(dz, flat));
  rotZ(buf, Math.atan2(-dx, dy));
  move(buf, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return buf;
}

/** the outline of a polygon plus spokes from its centre — a drawn glyph */
export function fanPolygon(pts, { n = 900, seed = 10 } = {}) {
  const rand = rnd(seed);
  const k = Math.max(2, Math.round(Math.sqrt(Math.max(60, n)) * 0.2));
  const out = [];
  const idx = [];

  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let s = 0; s < k; s++) {
      const t = s / k;
      out.push(
        a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 0.0032,
        a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * 0.0032,
        0,
      );
    }
  }
  const ring = out.length / 3;
  for (let i = 0; i < ring; i++) idx.push(i, (i + 1) % ring);

  for (const p of pts) {
    const base = out.length / 3;
    const steps = Math.max(3, Math.round(k * 1.6));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      out.push(p[0] * t + (rand() - 0.5) * 0.0032, p[1] * t + (rand() - 0.5) * 0.0032, 0);
    }
    for (let s = 0; s < steps; s++) idx.push(base + s, base + s + 1);
  }

  const buf = new Float32Array(out);
  buf.lines = new Uint32Array(idx);
  return buf;
}

/** an n-pointed star in the XY plane, first point straight up */
export function star({ points = 5, rOut = 1, rIn = 0.42, n = 900, seed = 11 } = {}) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i / (points * 2)) * TAU;
    const r = i % 2 ? rIn : rOut;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return fanPolygon(pts, { n, seed });
}

/** a smooth body of revolution through a vertical profile [[y, rx, rz], ...] */
export function loft(profile, { n = 1400, seed = 13, y0 = null, y1 = null, sx = 1, sz = 1 } = {}) {
  const lo = y0 ?? profile[0][0], hi = y1 ?? profile[profile.length - 1][0];
  const radii = (y) => {
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i];
      if (y <= b[0]) {
        const t = Math.min(1, Math.max(0, (y - a[0]) / ((b[0] - a[0]) || 1)));
        return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      }
    }
    const last = profile[profile.length - 1];
    return [last[1], last[2]];
  };
  const { nu, nv } = res(n, { max: 26 });
  const rows = Math.max(4, Math.min(18, nv));
  const prof = [];
  for (let j = 0; j < rows; j++) {
    const y = lo + (j / (rows - 1)) * (hi - lo);
    const [rx, rz] = radii(y);
    prof.push([rx * sx, y, rz * sz]);
  }
  return lathe(prof, { nu, seed });
}

/** a plotted stroke through a polyline — seams, belt lines, panel edges */
export function polyline(pts, { n = 160, r = 0.008, seed = 14 } = {}) {
  const rand = rnd(seed);
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    segs.push([a, b, len]); total += len;
  }
  if (!segs.length) return new Float32Array(0);
  const steps = Math.max(6, Math.round(Math.sqrt(Math.max(60, n)) * 2.4));
  const out = new Float32Array(steps * 3);
  for (let i = 0; i < steps; i++) {
    let d = (i / (steps - 1)) * total, k = 0;
    while (k < segs.length - 1 && d > segs[k][2]) { d -= segs[k][2]; k++; }
    const [a, b, len] = segs[k];
    const t = len ? Math.min(1, d / len) : 0;
    out[i * 3] = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 2 * r;
    out[i * 3 + 1] = a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * 2 * r;
    out[i * 3 + 2] = a[2] + (b[2] - a[2]) * t + (rand() - 0.5) * 2 * r;
  }
  return chain(out);
}

/** a single drawn line — piping, webbing, panel gaps */
export function lineCloud(a, b, { n = 120, r = 0.012, seed = 12 } = {}) {
  const rand = rnd(seed);
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  let px = -dy, py = dx;
  if (Math.abs(px) + Math.abs(py) < 1e-4) { px = 1; py = 0; }
  const pl = Math.hypot(px, py) || 1;
  px /= pl; py /= pl;
  const steps = Math.max(4, Math.round(Math.sqrt(Math.max(40, n)) * 1.9));
  const out = new Float32Array(steps * 3);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    out[i * 3] = a[0] + dx * t + px * (rand() - 0.5) * 2 * r;
    out[i * 3 + 1] = a[1] + dy * t + py * (rand() - 0.5) * 2 * r;
    out[i * 3 + 2] = a[2] + dz * t + (rand() - 0.5) * 2 * r;
  }
  return chain(out);
}
