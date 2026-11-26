import { P, I } from './parts.js';
import { humanoid, HEAD_Y } from './figure.js';
import {
  cylinder, sphere, torus, disc, merge, move, rotX, rotZ, polyline, lineCloud,
} from './shapes.js';

const C = {
  red: '#cb3540',
  redDeep: '#8e1f28',
  gold: '#dfa94e',
  steel: '#8fa2b8',
  arc: '#82ecff',
};

/* Slit sensors and panel gaps are drawn as thin clouds so the suit keeps a
   crisp silhouette instead of gaining another box at every detail. */
export default {
  id: 'ironman',
  name: 'Iron Man Mark L',
  category: 'Stark Armor',
  short: 'Mark L',
  subtitle:
    'Nanoparticle armour, 12 plate groups, one arc reactor. Open your hand to pull the suit apart plate by plate and trace where the power goes.',
  build() {
    const body = humanoid({ slim: 1.02, stance: 0.2 });

    /* ---- head ---- */
    const helmet = merge(
      body.helmet,
      ...[1, -1].map((s, i) => {
        const ear = sphere({ r: 1, n: 160, seed: 1590 + i, sx: 0.022, sy: 0.052, sz: 0.052 });
        move(ear, s * 0.193, 0.0, 0.012);
        return ear;
      }),
      polyline([
        [0, 0.24, 0.02], [0, 0.235, 0.12], [0, 0.19, 0.19], [0, 0.08, 0.212],
      ], { n: 140, r: 0.005, seed: 1592 }),
      lineCloud([-0.15, -0.155, 0.15], [0.15, -0.155, 0.15], { n: 90, r: 0.004, seed: 1593 }),
    );

    const faceplate = merge(
      (() => {
        const f = sphere({ r: 1, n: 880, seed: 1601, sx: 0.19, sy: 0.214, sz: 0.092 });
        move(f, 0, 0.014, 0.138);
        return f;
      })(),
      /* brow ridge, nose ridge and cheek planes */
      polyline([
        [-0.155, 0.078, 0.192], [-0.08, 0.098, 0.216], [0, 0.102, 0.222],
        [0.08, 0.098, 0.216], [0.155, 0.078, 0.192],
      ], { n: 220, r: 0.005, seed: 1604 }),
      lineCloud([0, 0.09, 0.228], [0, -0.06, 0.238], { n: 110, r: 0.005, seed: 1605 }),
      polyline([[0.142, 0.03, 0.196], [0.1, -0.06, 0.222], [0.062, -0.145, 0.216]], { n: 120, r: 0.004, seed: 1606 }),
      polyline([[-0.142, 0.03, 0.196], [-0.1, -0.06, 0.222], [-0.062, -0.145, 0.216]], { n: 120, r: 0.004, seed: 1607 }),
      /* mouth vent: three machined slits */
      ...[-0.102, -0.124, -0.146].map((y, i) =>
        lineCloud([-0.048, y, 0.226], [0.048, y, 0.226], { n: 60, r: 0.004, seed: 1608 + i })),
      (() => {
        const chin = sphere({ r: 1, n: 260, seed: 1612, sx: 0.088, sy: 0.048, sz: 0.05 });
        move(chin, 0, -0.196, 0.172);
        return chin;
      })(),
    );
    move(faceplate, 0, HEAD_Y, 0);

    const optics = merge(
      ...[1, -1].map((s, i) => {
        const e = sphere({ r: 1, n: 280, seed: 1610 + i, sx: 0.052, sy: 0.016, sz: 0.012 });
        rotZ(e, s * -0.18);
        move(e, s * 0.088, 0.052, 0.232);
        return e;
      }),
    );
    move(optics, 0, HEAD_Y, 0);

    /* ---- chest ---- */
    const chest = merge(
      body.chest,
      body.flanks,
      /* yoke and rib seams */
      polyline([
        [-0.33, 1.47, 0.13], [-0.18, 1.5, 0.19], [0, 1.505, 0.205],
        [0.18, 1.5, 0.19], [0.33, 1.47, 0.13],
      ], { n: 220, r: 0.006, seed: 1614 }),
      lineCloud([0.13, 1.33, 0.225], [0.3, 1.45, 0.16], { n: 90, r: 0.004, seed: 1615 }),
      lineCloud([-0.13, 1.33, 0.225], [-0.3, 1.45, 0.16], { n: 90, r: 0.004, seed: 1616 }),
      lineCloud([0.2, 1.2, 0.21], [0.33, 1.16, 0.16], { n: 80, r: 0.004, seed: 1617 }),
      lineCloud([-0.2, 1.2, 0.21], [-0.33, 1.16, 0.16], { n: 80, r: 0.004, seed: 1618 }),
    );

    const reactor = merge(
      (() => {
        const t = torus({ R: 0.126, r: 0.023, n: 520, seed: 1620 });
        rotX(t, Math.PI / 2);
        return t;
      })(),
      (() => {
        const t = torus({ R: 0.094, r: 0.009, n: 340, seed: 1622 });
        rotX(t, Math.PI / 2);
        return t;
      })(),
      (() => {
        const d = disc({ r: 0.108, n: 620, seed: 1621 });
        rotX(d, Math.PI / 2);
        return d;
      })(),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const c = sphere({ r: 1, n: 90, seed: 1630 + i, sx: 0.014, sy: 0.032, sz: 0.012 });
        rotZ(c, a);
        move(c, Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0.012);
        return c;
      }),
    );
    move(reactor, 0, 1.315, 0.232);

    const pauldrons = merge(
      ...[1, -1].map((s, i) => {
        const p = sphere({ r: 1, n: 450, seed: 1640 + i, sx: 0.202, sy: 0.152, sz: 0.19 });
        move(p, s * 0.452, 1.452, 0);
        const trim = torus({ R: 0.15, r: 0.018, n: 230, seed: 1642 + i });
        rotZ(trim, Math.PI / 2);
        move(trim, s * 0.452, 1.436, 0);
        const lip = sphere({ r: 1, n: 210, seed: 1644 + i, sx: 0.172, sy: 0.062, sz: 0.158 });
        move(lip, s * 0.462, 1.372, 0.006);
        return merge(p, trim, lip);
      }),
    );

    /* ---- arms and hands ---- */
    const arms = merge(
      body.arms,
      ...[1, -1].map((s, i) => {
        const bicep = sphere({ r: 1, n: 230, seed: 1660 + i, sx: 0.072, sy: 0.105, sz: 0.088 });
        move(bicep, s * 0.525, 1.19, 0.036);
        const seam = lineCloud([s * 0.6, 0.92, 0.06], [s * 0.635, 0.5, 0.055], { n: 90, r: 0.004, seed: 1662 + i });
        return merge(bicep, seam);
      }),
    );

    const gauntlets = merge(
      body.hands,
      ...[1, -1].map((s, i) => {
        const t = torus({ R: 0.082, r: 0.017, n: 230, seed: 1650 + i });
        move(t, s * 0.646, 0.424, 0.028);
        const plate = sphere({ r: 1, n: 170, seed: 1652 + i, sx: 0.056, sy: 0.032, sz: 0.031 });
        move(plate, s * 0.646, 0.244, 0.052);
        return merge(t, plate);
      }),
    );

    const repulsor = (s, seed) => {
      const d = disc({ r: 0.042, n: 340, seed });
      rotX(d, Math.PI / 2);
      move(d, s * 0.646, 0.302, 0.062);
      const ring = torus({ R: 0.044, r: 0.009, n: 200, seed: seed + 1 });
      rotX(ring, Math.PI / 2);
      move(ring, s * 0.646, 0.302, 0.062);
      return merge(d, ring);
    };
    const thruster = (s, seed) => {
      const n = cylinder({ r: 0.062, r2: 0.044, h: 0.078, n: 260, seed });
      move(n, s * 0.198, -1.33, 0.004);
      return n;
    };

    /* ---- waist and legs ---- */
    const beltRing = merge(
      (() => {
        const t = torus({ R: 0.312, r: 0.021, n: 460, seed: 1670 });
        move(t, 0, 0.702, 0);
        return t;
      })(),
      ...[1, -1].map((s, i) => {
        const pod = sphere({ r: 1, n: 160, seed: 1672 + i, sx: 0.046, sy: 0.058, sz: 0.042 });
        move(pod, s * 0.318, 0.686, 0.02);
        return pod;
      }),
    );
    const abs = merge(
      body.abs,
      ...[1.0, 0.928, 0.856].map((y, i) =>
        polyline([[-0.17, y, 0.174], [0, y + 0.006, 0.192], [0.17, y, 0.174]], { n: 150, r: 0.004, seed: 1676 + i })),
    );

    const legs = merge(
      body.legs,
      ...[1, -1].map((s, i) => {
        const thigh = sphere({ r: 1, n: 270, seed: 1680 + i, sx: 0.092, sy: 0.155, sz: 0.086 });
        move(thigh, s * 0.245, 0.14, 0.055);
        const knee = sphere({ r: 1, n: 220, seed: 1682 + i, sx: 0.098, sy: 0.078, sz: 0.082 });
        move(knee, s * 0.223, -0.305, 0.062);
        const greave = sphere({ r: 1, n: 250, seed: 1684 + i, sx: 0.084, sy: 0.15, sz: 0.08 });
        move(greave, s * 0.208, -0.715, 0.05);
        const seam = lineCloud([s * 0.29, 0.34, 0.02], [s * 0.246, -0.26, 0.02], { n: 110, r: 0.004, seed: 1686 + i });
        return merge(thigh, knee, greave, seam);
      }),
    );

    const boots = merge(
      body.boots,
      ...[1, -1].map((s, i) => {
        const rim = torus({ R: 0.092, r: 0.014, n: 180, seed: 1690 + i });
        move(rim, s * 0.2, -1.148, 0.008);
        const toe = lineCloud([s * 0.2 - 0.055, -1.33, 0.2], [s * 0.2 + 0.055, -1.33, 0.2], { n: 70, r: 0.004, seed: 1692 + i });
        return merge(rim, toe);
      }),
    );

    return [
      P('Helmet', 'The shell is red, the crown is a single cast piece, and the whole thing seals at the collar for vacuum work.', C.red, [I(helmet, [0, 2.0, 0.3])]),
      P('Faceplate', 'Gold-titanium plate that slides up off the face. The hinge is behind the ears, not on the jaw.', C.gold, [I(faceplate, [0, 1.1, 2.0])]),
      P('Optics', 'Two slit sensors on a HUD overlay — the suit sees the room twice, once for you and once for the AI.', C.arc, [I(optics, [-0.7, 0.6, 2.2])]),
      P('Chest armour', 'The main red shell and the pectoral plates. This is the load-bearing section the reactor is keyed into.', C.red, [I(chest, [-1.8, 0.4, 0.4])]),
      P('Arc reactor', 'A palladium-free arc reactor in the sternum housing. It powers the suit and, at full draw, the unibeam.', C.arc, [I(reactor, [0.5, -0.2, 2.4])]),
      P('Pauldrons', 'Shoulder caps on magnetic collars: they float over the joint so the arm can pass under them at full stretch.', C.red, [I(pauldrons, [2.0, 1.1, -0.2])]),
      P('Arms', 'Upper arm and forearm sleeves, with the wrist servo and the repulsor conduit running inside.', C.red, [I(arms, [2.6, -0.3, 0])]),
      P('Gauntlets', 'Gold knuckle plates and the wrist cuff that locks the hand into the flight-control loop.', C.gold, [I(gauntlets, [2.2, -1.3, 0.5])]),
      P('Repulsors & thrusters', 'Palm emitters plus the boot nozzles. Flight is these five points of thrust fighting gravity.', C.arc, [
        I(repulsor(1, 1680), [1.6, -1.0, 1.1]),
        I(repulsor(-1, 1690), [-1.6, -1.0, 1.1]),
        I(thruster(1, 1682), [0.5, -2.2, 0.2]),
        I(thruster(-1, 1683), [-0.5, -2.2, 0.2]),
      ]),
      P('Abdomen', 'Segmented gold plates over a flexible core — the only part of the suit designed to twist.', C.gold, [I(abs, [-1.4, -0.4, 1.3])]),
      P('Pelvis & hip plates', 'Armoured hips with the flight stabiliser and the suit’s power bus routed through.', C.red, [I(body.pelvis, [0.3, -1.5, 0.7])]),
      P('Legs', 'Thigh and shin shells with knee actuators; the outer seam is where the nanites re-form after a hit.', C.red, [I(legs, [1.4, -1.6, 0.2])]),
      P('Boots', 'Armoured feet with a stabiliser fin under each sole — they take the landing from three storeys up.', C.red, [I(boots, [-0.9, -2.0, 0.4])]),
    ];
  },
};
