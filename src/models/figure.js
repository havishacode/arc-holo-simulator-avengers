import {
  cylinder, sphere, torus, segment, merge, move, loft, polyline, lineCloud,
} from './shapes.js';

/* A humanoid suit skeleton, returned as separate clouds so each archive entry
   can colour and decorate it differently. Feet sit at y ≈ -1.40, crown at 2.10.

   The body is a loft through a single torso profile rather than a stack of
   primitives: the silhouette stays a smooth curve, so the figure reads as a
   person instead of a pile of boxes at thumbnail size. */

export const HEAD_Y = 1.86;

/* world height, half-width, half-depth */
const TORSO = [
  [0.455, 0.272, 0.178],
  [0.580, 0.315, 0.200],
  [0.700, 0.328, 0.202],
  [0.800, 0.288, 0.182],
  [0.900, 0.266, 0.170],
  [1.000, 0.292, 0.182],
  [1.100, 0.332, 0.202],
  [1.220, 0.378, 0.226],
  [1.320, 0.402, 0.236],
  [1.420, 0.406, 0.222],
  [1.500, 0.370, 0.192],
  [1.565, 0.298, 0.156],
];

export function humanoid({ slim = 1, stance = 0.19, armOut = 0, armZ = 0 } = {}) {
  const k = slim;
  const d = 0.55 + 0.45 * slim; // depth follows width, less aggressively

  /* ---- head ---- */
  const cranium = sphere({ r: 1, n: 1050, seed: 1101, sx: 0.208 * k, sy: 0.238, sz: 0.215 * d });
  const jaw = sphere({ r: 1, n: 460, seed: 1102, sx: 0.166 * k, sy: 0.118, sz: 0.178 * d });
  move(jaw, 0, -0.176, 0.018);
  const jawLine = torus({ R: 0.143 * k, r: 0.019, n: 230, seed: 1103 });
  move(jawLine, 0, -0.176, 0.012);
  const brow = lineCloud(
    [-0.148 * k, 0.032, 0.198 * d],
    [0.148 * k, 0.032, 0.198 * d],
    { n: 70, r: 0.005, seed: 1104 },
  );
  const helmet = merge(cranium, jaw, jawLine, brow);
  move(helmet, 0, HEAD_Y, 0);

  /* ---- neck ---- */
  const neck = merge(
    cylinder({ r: 0.076 * k, h: 0.21, n: 210, seed: 1111 }),
    (() => {
      const c = torus({ R: 0.128 * k, r: 0.022, n: 250, seed: 1112 });
      return c;
    })(),
  );
  move(neck, 0, 1.665, 0);

  /* ---- torso ---- */
  const chest = merge(
    loft(TORSO, { y0: 1.02, y1: 1.568, n: 1650, seed: 1121, sx: k, sz: d }),
    ...[1, -1].map((s, i) => {
      const p = sphere({ r: 1, n: 230, seed: 1122 + i, sx: 0.158 * k, sy: 0.108, sz: 0.062 });
      move(p, s * 0.152 * k, 1.328, 0.188 * d);
      return p;
    }),
    lineCloud([0, 1.45, 0.226 * d], [0, 1.14, 0.212 * d], { n: 80, r: 0.005, seed: 1125 }),
    neck,
  );

  const flanks = merge(
    ...[1, -1].map((s, i) => {
      const f = sphere({ r: 1, n: 240, seed: 1131 + i, sx: 0.052 * k, sy: 0.145, sz: 0.125 * d });
      move(f, s * 0.342 * k, 1.155, 0.015);
      return f;
    }),
  );

  const abs = merge(
    loft(TORSO, { y0: 0.74, y1: 1.02, n: 820, seed: 1140, sx: k, sz: d }),
    ...[0.985, 0.895, 0.805].flatMap((y, row) => [1, -1].map((s, i) => {
      const p = sphere({ r: 1, n: 155, seed: 1141 + row * 4 + i, sx: 0.06 * k, sy: 0.038, sz: 0.045 });
      move(p, s * 0.066 * k, y, 0.152 * d);
      return p;
    })),
    lineCloud([0, 1.0, 0.176 * d], [0, 0.77, 0.17 * d], { n: 62, r: 0.005, seed: 1156 }),
  );

  const pelvis = merge(
    loft(TORSO, { y0: 0.452, y1: 0.74, n: 760, seed: 1161, sx: k, sz: d }),
    ...[1, -1].map((s, i) => {
      const h = sphere({ r: 1, n: 200, seed: 1162 + i, sx: 0.082 * k, sy: 0.088, sz: 0.068 });
      move(h, s * 0.232 * k, 0.632, 0.052 * d);
      return h;
    }),
    polyline([
      [-0.29 * k, 0.706, 0.148 * d], [-0.15 * k, 0.678, 0.192 * d],
      [0, 0.668, 0.2 * d],
      [0.15 * k, 0.678, 0.192 * d], [0.29 * k, 0.706, 0.148 * d],
    ], { n: 145, r: 0.006, seed: 1166 }),
  );

  /* ---- arms ---- */
  const arm = (s, seed) => {
    const sx = s * 0.452 * k;
    const ex = s * (0.582 * k + armOut * 0.5);
    const wx = s * (0.646 * k + armOut);
    const shoulder = sphere({ r: 1, n: 300, seed: seed + 1, sx: 0.145, sy: 0.135, sz: 0.142 });
    move(shoulder, sx, 1.428, 0);
    const upper = segment([sx, 1.4, 0], [ex, 0.98, 0.018 + armZ], { r1: 0.118, r2: 0.088, n: 340, seed: seed + 2 });
    const elbow = sphere({ r: 1, n: 200, seed: seed + 3, sx: 0.086, sy: 0.092, sz: 0.092 });
    move(elbow, ex, 0.955, 0.018 + armZ);
    const fore = segment([ex, 0.93, 0.018 + armZ], [wx, 0.42, 0.026 + armZ * 1.4], { r1: 0.085, r2: 0.06, n: 320, seed: seed + 4 });
    const cuff = torus({ R: 0.064, r: 0.014, n: 150, seed: seed + 5 });
    move(cuff, wx, 0.418, 0.026 + armZ * 1.4);
    return merge(shoulder, upper, elbow, fore, cuff);
  };
  const arms = merge(arm(1, 1200), arm(-1, 1250));

  /* ---- hands: palm, knuckle mass and four tapered fingers ---- */
  const hand = (s, seed) => {
    const wx = s * (0.646 * k + armOut);
    const z = 0.026 + armZ * 1.4;
    const palm = sphere({ r: 1, n: 200, seed, sx: 0.058, sy: 0.078, sz: 0.036 });
    move(palm, wx, 0.3, z);
    const knuckles = sphere({ r: 1, n: 140, seed: seed + 1, sx: 0.059, sy: 0.034, sz: 0.033 });
    move(knuckles, wx, 0.233, z + 0.004);
    const digits = [];
    [-0.039, -0.013, 0.013, 0.037].forEach((ox, i) => {
      const tipX = wx + ox * (1 + i * 0.06);
      digits.push(segment(
        [wx + ox, 0.232, z + 0.004],
        [tipX, 0.152, z + 0.006],
        { r1: 0.016, r2: 0.012, n: 85, seed: seed + 10 + i },
      ));
    });
    const thumb = segment(
      [wx - s * 0.05, 0.31, z + 0.004],
      [wx - s * 0.078, 0.245, z + 0.02],
      { r1: 0.021, r2: 0.013, n: 85, seed: seed + 20 },
    );
    return merge(palm, knuckles, ...digits, thumb);
  };
  const hands = merge(hand(1, 1300), hand(-1, 1360));

  /* ---- legs ---- */
  const leg = (s, seed) => {
    const hipX = s * 0.172 * k;
    const kneeX = s * (stance + 0.028);
    const ankleX = s * stance;
    const thigh = segment([hipX, 0.55, 0], [kneeX, -0.28, 0.016], { r1: 0.158, r2: 0.118, n: 390, seed });
    const knee = sphere({ r: 1, n: 200, seed: seed + 1, sx: 0.118, sy: 0.1, sz: 0.122 });
    move(knee, kneeX, -0.31, 0.018);
    const calf = sphere({ r: 1, n: 220, seed: seed + 2, sx: 0.098, sy: 0.175, sz: 0.1 });
    move(calf, kneeX * 0.98, -0.66, -0.002);
    const shin = segment([kneeX, -0.34, 0.016], [ankleX, -1.11, 0.008], { r1: 0.118, r2: 0.076, n: 380, seed: seed + 3 });
    return merge(thigh, knee, calf, shin);
  };
  const legs = merge(leg(1, 1400), leg(-1, 1470));

  /* ---- boots: rounded shoe over a thin sole, no hard boxes ---- */
  const boot = (s, seed) => {
    const x = s * stance;
    const cuff = torus({ R: 0.088, r: 0.017, n: 165, seed });
    move(cuff, x, -1.128, 0.008);
    const ankle = sphere({ r: 1, n: 180, seed: seed + 1, sx: 0.088, sy: 0.078, sz: 0.095 });
    move(ankle, x, -1.2, 0.012);
    const foot = sphere({ r: 1, n: 220, seed: seed + 2, sx: 0.103, sy: 0.082, sz: 0.155 });
    move(foot, x, -1.298, 0.048);
    const toe = sphere({ r: 1, n: 165, seed: seed + 3, sx: 0.088, sy: 0.052, sz: 0.082 });
    move(toe, x, -1.335, 0.163);
    const heel = sphere({ r: 1, n: 130, seed: seed + 4, sx: 0.084, sy: 0.072, sz: 0.068 });
    move(heel, x, -1.291, -0.055);
    const sole = sphere({ r: 1, n: 205, seed: seed + 5, sx: 0.108, sy: 0.022, sz: 0.19 });
    move(sole, x, -1.375, 0.045);
    return merge(cuff, ankle, foot, toe, heel, sole);
  };
  const boots = merge(boot(1, 1500), boot(-1, 1560));

  return { helmet, chest, flanks, abs, pelvis, arms, hands, legs, boots };
}
