import { P, I } from './parts.js';
import { annulus, disc, torus, cylinder, box, star, merge, move, rotX, rotZ } from './shapes.js';

const C = {
  rim: '#cfd9e8',
  red: '#ff3b4c',
  redLit: '#ff6c74',
  silver: '#b7c4d6',
  blue: '#4a86ff',
  white: '#f3f8ff',
  strap: '#7d5541',
  bracket: '#8e99ab',
};

const R = 1.62;

/* disc primitives are built in XZ, the shield faces the camera in XY */
const face = (buf) => rotX(buf, Math.PI / 2);

/* the slight dish of the shield: front surface lifts toward the centre */
const dome = (buf, depth = 0.13) => {
  for (let i = 0; i < buf.length; i += 3) {
    const r = Math.hypot(buf[i], buf[i + 1]) / R;
    buf[i + 2] += depth * (1 - r * r);
  }
  return buf;
};

export default {
  id: 'shield',
  name: "Captain America's Shield",
  category: 'Vibranium',
  short: 'Shield',
  subtitle:
    'A 1.2 metre disc of Wakandan vibranium in five concentric fields. Open your hand and the rings lift away one by one, back to the strap harness.',
  build() {
    /* ---- the disc ---- */
    const rim = merge(
      torus({ R: R - 0.035, r: 0.065, n: 1700, seed: 11 }),
      cylinder({ r: R, r2: R, h: 0.06, n: 1000, caps: false, seed: 12 }),
    );
    face(rim);
    dome(rim, 0.1);

    const red = merge(
      annulus({ rOut: 1.5, rIn: 1.25, n: 2600, seed: 21 }),
      annulus({ rOut: 1.18, rIn: 0.9, n: 1900, seed: 22 }),
    );
    face(red);
    dome(red);

    const silver = merge(
      annulus({ rOut: 1.25, rIn: 1.18, n: 800, seed: 31 }),
      annulus({ rOut: 0.9, rIn: 0.83, n: 700, seed: 32 }),
      annulus({ rOut: 1.58, rIn: 1.5, n: 700, seed: 33 }),
    );
    face(silver);
    dome(silver, 0.135);

    const blue = disc({ r: 0.84, n: 2400, seed: 41 });
    face(blue);
    dome(blue, 0.145);

    const starCloud = star({ points: 5, rOut: 0.52, rIn: 0.2, n: 1500, seed: 51 });
    dome(starCloud, 0.15);
    move(starCloud, 0, 0, 0.005);

    /* ---- the back ---- */
    const straps = merge(
      (() => {
        const b = box({ w: 1.45, h: 0.17, d: 0.055, n: 620, seed: 61 });
        move(b, 0, 0.5, -0.2);
        return b;
      })(),
      (() => {
        const b = box({ w: 1.45, h: 0.17, d: 0.055, n: 620, seed: 62 });
        move(b, 0, -0.5, -0.2);
        return b;
      })(),
      (() => {
        const b = box({ w: 0.16, h: 0.6, d: 0.05, n: 300, seed: 63 });
        move(b, 0.62, 0, -0.22);
        return b;
      })(),
    );

    const bracket = merge(
      (() => {
        const b = box({ w: 0.34, h: 0.1, d: 0.07, n: 220, seed: 71 });
        move(b, 0, 0, -0.31);
        return b;
      })(),
      (() => {
        const t = torus({ R: 0.11, r: 0.022, n: 320, seed: 72 });
        rotZ(t, Math.PI / 2);
        move(t, 0.18, 0, -0.31);
        return t;
      })(),
      (() => {
        const t = torus({ R: 0.11, r: 0.022, n: 320, seed: 73 });
        rotZ(t, Math.PI / 2);
        move(t, -0.18, 0, -0.31);
        return t;
      })(),
    );

    return [
      P('Vibranium rim', 'The outer edge is the only structural ring. It takes a hit and bleeds the energy sideways instead of through your arm.', C.rim, [I(rim, [0, 0, -0.9])]),
      P('Red enamel', 'Two red fields — the outermost and the one around the star. Painted, then baked, then painted again.', C.red, [I(red, [0.45, -0.4, 0.5])]),
      P('Silver rings', 'Thin polished bands that separate the red fields and carry the shield’s balance point.', C.silver, [I(silver, [-0.5, 0.45, 0.9])]),
      P('Blue field', 'The deep blue centre plate the star is set into. Steel backing, vibranium skin.', C.blue, [I(blue, [0.35, -0.4, 1.3])]),
      P('White star', 'A five-pointed star, laid on by eye and centred by feel — the only decoration the shield has ever had.', C.white, [I(starCloud, [-0.3, 0.5, 1.7])]),
      P('Strap harness', 'Two leather forearm straps on the back. Everything you feel through the shield arrives through these.', C.strap, [I(straps, [0, 0, -1.6])]),
      P('Center bracket', 'The machined grip and the two rivets that hold the ring to the harness.', C.bracket, [I(bracket, [0.7, -0.5, -1.1])]),
    ];
  },
};
