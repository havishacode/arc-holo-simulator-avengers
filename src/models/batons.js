import { P, I } from './parts.js';
import {
  cylinder, torus, box, fanPolygon, merge, move, rotX, rotZ,
} from './shapes.js';

const C = {
  steel: '#9aa4b6',
  dark: '#4d5462',
  grip: '#4b5364',
  glow: '#46d2ee',
  tip: '#bfefff',
  red: '#e0404f',
  redLit: '#ff6c78',
};

/* one baton: a shaft with a centre grip, two stun cells and machined end caps,
   rotated about Z and pushed back to z so the pair can cross */
function baton(angle, z, seed) {
  const place = (buf) => {
    rotZ(buf, angle);
    move(buf, 0, 0, z);
    return buf;
  };

  const shaft = place(cylinder({ r: 0.056, h: 2.34, n: 1500, seed }));

  // the grip sits low on the shaft, so the cross stays a clean X of steel
  const grip = place(merge(
    (() => { const c = cylinder({ r: 0.084, h: 0.58, n: 700, seed: seed + 1 }); move(c, 0, -0.32, 0); return c; })(),
    (() => { const t = torus({ R: 0.086, r: 0.013, n: 280, seed: seed + 2 }); move(t, 0, -0.02, 0); return t; })(),
    (() => { const t = torus({ R: 0.086, r: 0.013, n: 280, seed: seed + 3 }); move(t, 0, -0.62, 0); return t; })(),
    (() => { const t = torus({ R: 0.105, r: 0.014, n: 260, seed: seed + 4 }); rotX(t, Math.PI / 2); move(t, 0, -0.78, 0); return t; })(),
  ));

  const cells = place(merge(
    ...[0.74, -0.74].map((y, i) => {
      const c = cylinder({ r: 0.048, h: 0.5, n: 520, seed: seed + 10 + i });
      move(c, 0, y, 0);
      return c;
    }),
  ));

  const tips = place(merge(
    ...[1.17, -1.17].map((y, i) => {
      const c = cylinder({ r: 0.05, r2: 0.026, h: 0.12, n: 260, seed: seed + 20 + i });
      move(c, 0, y, 0);
      return c;
    }),
  ));

  return { shaft, grip, cells, tips };
}

const A = baton(0.5, 0.12, 200);
const B = baton(-0.5, 0.2, 260);

export default {
  id: 'batons',
  name: "Black Widow's Batons",
  category: 'Field Gear',
  short: 'Batons',
  subtitle:
    'A matched pair of collapsible stun batons on a magnetic harness. Open your hand to split the pair, the grips and the charge cells.',
  build() {
    const shafts = merge(A.shaft, B.shaft);
    const grips = merge(A.grip, B.grip);
    const cells = merge(A.cells, B.cells);
    const tips = merge(A.tips, B.tips);

    /* the hourglass mark, sat behind the crossed pair */
    const emblemFace = fanPolygon([
      [-0.3, 0.34], [0.3, 0.34], [0.075, 0], [0.3, -0.34], [-0.3, -0.34], [-0.075, 0],
    ], { n: 1300, seed: 301 });
    const emblem = merge(
      emblemFace,
      (() => {
        const t = torus({ R: 0.56, r: 0.018, n: 900, seed: 302 });
        rotX(t, Math.PI / 2);
        return t;
      })(),
    );
    move(emblem, 0, 0, -0.22);

    /* two angled clamps and a belt mount, hidden behind the cross */
    const clamps = merge(
      ...[1, -1].map((s, i) => {
        const b = box({ w: 0.16, h: 0.34, d: 0.1, n: 260, seed: 310 + i });
        rotZ(b, s * -0.5);
        move(b, s * 0.42, -0.42, -0.24);
        return b;
      }),
      (() => {
        const b = box({ w: 0.62, h: 0.09, d: 0.08, n: 300, seed: 313 });
        move(b, 0, -0.72, -0.24);
        return b;
      })(),
    );

    return [
      P('Baton shafts', 'Collapsible telescoping steel — two sections per baton, locked with a twist at the grip.', C.steel, [
        I(A.shaft, [0.9, 0.8, 0.2]),
        I(B.shaft, [-0.9, 0.8, 0.2]),
      ]),
      P('Grips & lanyards', 'Moulded rubber grip with a wrist lanyard loop so a baton never leaves your hand mid-swing.', C.grip, [
        I(A.grip, [0.8, -0.2, 1.0]),
        I(B.grip, [-0.8, -0.2, 1.0]),
      ]),
      P('Stun cells', 'Capacitor cells in each baton: one charge is enough for a full shift on the range.', C.glow, [
        I(A.cells, [1.2, 0.6, 0.6]),
        I(B.cells, [-1.2, 0.6, 0.6]),
      ]),
      P('Emitter tips', 'Tungsten contacts at the ends. The arc jumps between them when the cells are hot.', C.tip, [
        I(A.tips, [0.6, 1.6, 0.2]),
        I(B.tips, [-0.6, 1.6, 0.2]),
      ]),
      P('Widow emblem', 'The hourglass mark on the harness plate: two triangles, nothing wasted.', C.red, [I(emblem, [0, 0, -2.2])]),
      P('Holster clamps', 'Two magnetic clamps on a belt rail. They release on a wrist flick and never on a fall.', C.dark, [I(clamps, [0, -1.4, -1.4])]),
    ];
  },
};
