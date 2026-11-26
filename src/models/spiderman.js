import { P, I } from './parts.js';
import { humanoid, HEAD_Y } from './figure.js';
import {
  sphere, torus, merge, move, rotZ, scale, fanPolygon, polyline, lineCloud, rnd,
} from './shapes.js';

const C = {
  red: '#c62330',
  redDeep: '#8e1620',
  blue: '#25488f',
  blueDeep: '#16295c',
  web: '#a83944',
  lens: '#f8fbff',
  emblem: '#ff6a75',
};

const HEAD_RX = 0.208, HEAD_RY = 0.238, HEAD_RZ = 0.215;

/* The webbing is projected onto the body surface rather than laid on a flat
   plane, so it wraps the chest and the mask and keeps its shape when the model
   is small. Spokes run out from the sternum, rings step away around it, and
   both are emitted as plotted strokes so the web reads as drawn line work. */
function webPatch({ cx, cy, rx, ry, rz, spokes, rings, n = 2800, seed, inner = 0.05 }) {
  const rand = rnd(seed), out = [], idx = [];
  const zAt = (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry;
    return rz * Math.sqrt(Math.max(0, 1 - u * u - v * v));
  };
  const push = (x, y) => {
    out.push(x + (rand() - 0.5) * 0.004, y + (rand() - 0.5) * 0.004, zAt(x, y) + 0.007);
    return out.length / 3 - 1;
  };
  const steps = Math.max(6, Math.round(Math.sqrt(n) * 0.3));

  for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * Math.PI * 2;
    let prev = -1;
    for (let i = 0; i <= steps; i++) {
      const t = inner + (i / steps) * (1 - inner);
      const k = push(cx + Math.cos(a) * rx * t, cy + Math.sin(a) * ry * t);
      if (prev >= 0) idx.push(prev, k);
      prev = k;
    }
  }

  const around = Math.max(30, Math.round(spokes * 4.5));
  for (let r = 1; r <= rings; r++) {
    const t = r / (rings + 0.55);
    let first = -1, prev = -1;
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2;
      const k = push(cx + Math.cos(a) * rx * t, cy + Math.sin(a) * ry * t);
      if (i === 0) first = k; else idx.push(prev, k);
      prev = k;
    }
    idx.push(prev, first);
  }

  const buf = new Float32Array(out);
  buf.lines = new Uint32Array(idx);
  return buf;
}

/* A lens is a flat outline sampled inside, then dropped onto the mask ellipsoid
   so it curves with the head instead of floating in front of it. */
function lensPatch(side, grow, zOff, seed, n) {
  const pts = [
    [-0.088, 0.008], [-0.064, 0.062], [-0.008, 0.088], [0.048, 0.066],
    [0.082, 0.016], [0.062, -0.052], [0.0, -0.086], [-0.058, -0.052],
  ].map(([x, y]) => [x * grow, y * grow]);
  const b = fanPolygon(pts, { n, seed });
  rotZ(b, 0.18);
  if (side < 0) scale(b, -1, 1, 1);
  const cx = side * 0.098, cy = HEAD_Y + 0.03;
  const out = [];
  for (let i = 0; i < b.length; i += 3) {
    const x = cx + b[i], y = cy + b[i + 1];
    const u = x / HEAD_RX, v = (y - HEAD_Y) / HEAD_RY;
    out.push(x, y, zOff + HEAD_RZ * Math.sqrt(Math.max(0, 1 - u * u - v * v)));
  }
  const buf = new Float32Array(out);
  buf.lines = b.lines;
  return buf;
}

/* the black widow spider, rebuilt as a bright emblem for the hologram */
function spider(cx, cy, cz, k) {
  const parts = [];
  const bodyCore = sphere({ r: 1, n: 520, seed: 1711, sx: 0.042 * k, sy: 0.085 * k, sz: 0.018 });
  move(bodyCore, cx, cy - 0.01 * k, cz);
  parts.push(bodyCore);
  const head = sphere({ r: 1, n: 260, seed: 1712, sx: 0.032 * k, sy: 0.032 * k, sz: 0.016 });
  move(head, cx, cy + 0.1 * k, cz);
  parts.push(head);

  const legs = [
    [[0.02, 0.06], [0.15, 0.13], [0.27, 0.06]],
    [[0.02, 0.03], [0.17, 0.06], [0.3, -0.04]],
    [[0.02, 0.0], [0.16, -0.04], [0.27, -0.16]],
    [[0.02, -0.04], [0.13, -0.12], [0.2, -0.26]],
  ];
  [1, -1].forEach((s, si) => {
    legs.forEach((seg, li) => {
      const p0 = [cx + seg[0][0] * k * s, cy + seg[0][1] * k, cz];
      const p1 = [cx + seg[1][0] * k * s, cy + seg[1][1] * k, cz];
      const p2 = [cx + seg[2][0] * k * s, cy + seg[2][1] * k, cz];
      parts.push(lineCloud(p0, p1, { n: 34, r: 0.0065, seed: 1720 + si * 40 + li * 3 }));
      parts.push(lineCloud(p1, p2, { n: 34, r: 0.0065, seed: 1721 + si * 40 + li * 3 }));
    });
  });
  return merge(...parts);
}

export default {
  id: 'spiderman',
  name: 'Spider-Man Suit',
  category: 'Suit Tech',
  short: 'Web Suit',
  subtitle:
    'Red over blue, printed webbing and a spider emblem over the sternum. Open your hand to separate the shell from the under-suit.',
  build() {
    const body = humanoid({ slim: 0.9, stance: 0.235, armOut: 0.04 });

    const mask = body.helmet;

    const lenses = merge(
      lensPatch(1, 1, 0.016, 1701, 760),
      lensPatch(-1, 1, 0.016, 1702, 760),
    );

    /* dark lens frames sit just under the white lens and flare out at the corners */
    const frames = merge(
      lensPatch(1, 1.16, 0.009, 1703, 380),
      lensPatch(-1, 1.16, 0.009, 1704, 380),
    );

    const maskWeb = merge(
      webPatch({
        cx: 0, cy: HEAD_Y + 0.02, rx: 0.196, ry: 0.222, rz: 0.209,
        spokes: 12, rings: 3, n: 1600, seed: 1800, inner: 0.045,
      }),
      frames,
    );

    const emblem = (() => {
      const e = spider(0, 0, 0.205, 0.82);
      move(e, 0, 1.2, 0);
      return e;
    })();

    /* red shell plus deltoid caps: the shoulder break is what makes the suit
       read as a suit rather than a red top with blue sleeves */
    const chest = merge(
      body.chest,
      ...[1, -1].map((s, i) => {
        const cap = sphere({ r: 1, n: 340, seed: 1750 + i, sx: 0.155, sy: 0.138, sz: 0.152 });
        move(cap, s * 0.45, 1.438, 0);
        const trim = polyline([
          [s * 0.28, 1.49, 0.15], [s * 0.4, 1.47, 0.08], [s * 0.46, 1.4, 0.03],
        ], { n: 100, r: 0.004, seed: 1752 + i });
        return merge(cap, trim);
      }),
    );

    const flanks = body.flanks;

    const torsoWeb = webPatch({
      cx: 0, cy: 1.27, rx: 0.365, ry: 0.205, rz: 0.228,
      spokes: 14, rings: 4, n: 2350, seed: 1900, inner: 0.07,
    });

    /* belt is a thin ring, not a slab */
    const beltRing = torus({ R: 0.318, r: 0.018, n: 700, seed: 1756 });
    move(beltRing, 0, 0.712, 0);

    const belt = merge(
      body.pelvis,
      beltRing,
      ...[1, -1].map((s, i) => {
        const seam = lineCloud([s * 0.3, 0.71, 0.12], [s * 0.12, 0.6, 0.19], { n: 90, r: 0.004, seed: 1754 + i });
        return seam;
      }),
    );

    const hands = merge(
      body.hands,
      ...[1, -1].map((s, i) => {
        const cuff = sphere({ r: 1, n: 140, seed: 1758 + i, sx: 0.072, sy: 0.026, sz: 0.058 });
        move(cuff, s * 0.652, 0.446, 0.026);
        const cartridge = sphere({ r: 1, n: 130, seed: 1760 + i, sx: 0.03, sy: 0.036, sz: 0.03 });
        move(cartridge, s * 0.662, 0.452, 0.062);
        return merge(cuff, cartridge);
      }),
    );

    return [
      P('Mask', 'One piece, no seams, with the lenses set into a soft frame so the fabric can flex.', C.red, [I(mask, [0, 1.9, 0.4])]),
      P('Eye lenses', 'Tinted polycarbonate over a white mesh — they reflect the light the way a camera lens does.', C.lens, [I(lenses, [0.5, 1.2, 2.2])]),
      P('Mask webbing', 'Printed web radiating from the bridge of the nose, with the dark frames around the lenses.', C.web, [I(maskWeb, [-1.0, 1.6, 1.4])]),
      P('Spider emblem', 'Eight legs traced over the sternum, screen-printed in one pass before the shell is cured.', C.emblem, [I(emblem, [0.9, -0.4, 2.2])]),
      P('Chest', 'Red shell over the pectorals, cut away under the arms for rotation, with red caps over the deltoids.', C.red, [I(chest, [-1.8, 0.3, 0.4])]),
      P('Side panels', 'Blue stretch panels down each flank: the suit’s give comes from here, not the chest.', C.blue, [I(flanks, [2.2, 0.1, 0.3])]),
      P('Torso webbing', 'The web printed across the red section — thousands of tiny lines that also stiffen the fabric.', C.web, [I(torsoWeb, [-0.4, 0.4, 2.4])]),
      P('Abdomen', 'Blue mid-section with the waistband; this is where the suit folds when you crouch.', C.blue, [I(body.abs, [-1.5, -0.5, 1.2])]),
      P('Arms', 'Blue sleeves with the wrist seals that hold the shooters in place.', C.blue, [I(body.arms, [2.5, -0.3, 0.2])]),
      P('Gloves & web-shooters', 'Palms and fingers with the wrist cartridges: a pinch of the palm fires the line.', C.red, [I(hands, [2.2, -1.5, 0.6])]),
      P('Hips & belt', 'Red waist and hip plates over the blue legs, with the belt line printed rather than stitched.', C.red, [I(belt, [1.0, -1.7, 0.4])]),
      P('Legs', 'Blue leggings with the web pattern carried down the outer thigh.', C.blue, [I(body.legs, [0.7, -1.5, 0.8])]),
      P('Boots', 'Red boots bonded to the leggings; the sole is thin enough to feel a ledge through it.', C.red, [I(body.boots, [-0.8, -1.9, 0.8])]),
    ];
  },
};
