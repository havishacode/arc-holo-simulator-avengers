import './styles.css';
import { HoloScene } from './scene.js';
import { HandTracker, cameraError } from './handTracking.js';
import { GestureEngine } from './gestureEngine.js';
import { MODELS, getModel } from './models/index.js';
import { DOSSIERS } from './dossier.js';

/* ---------------- refs ---------------- */
const $ = (id) => document.getElementById(id);
const video = $('video');
const sceneCanvas = $('scene');
const fx = $('fx');
const ctx = fx.getContext('2d');
const startEl = $('start');
const startMsg = $('startmsg');
const btnCam = $('btn-cam');
const btnMouse = $('btn-mouse');

/* the hero gate owns the screen: the working UI stays hidden behind it */
document.body.classList.add('gated');
function hideGate() {
  startEl.classList.add('hide');
  document.body.classList.remove('gated');
}

const ui = {
  cat: $('m-cat'), count: $('m-count'), name: $('m-name'), sub: $('m-sub'),
  track: $('s-track'), hands: $('s-hands'),
  rExplode: $('r-explode'), vExplode: $('v-explode'),
  rInt: $('r-int'), vInt: $('v-int'),
  partcard: $('partcard'), pcDot: $('pc-dot'), pcName: $('pc-name'), pcDesc: $('pc-desc'),
  bExplode: $('b-explode'), bSpin: $('b-spin'), bReset: $('b-reset'), bNext: $('b-next'),
  learn: $('m-learn'),
  tFeed: $('t-feed'), tSkel: $('t-skel'), tLabels: $('t-labels'), tFull: $('t-full'),
  chips: $('chips'), toast: $('toast'), banner: $('banner'),
  gestItems: Array.from(document.querySelectorAll('#gest li')),
};

/* ---------------- state ---------------- */
const scene = new HoloScene(sceneCanvas);
const tracker = new HandTracker();
const engine = new GestureEngine();

const state = {
  mode: 'idle',            // idle | camera | mouse
  modelIndex: 0,
  feed: true,
  skeleton: true,
  labels: true,
  hover: -1,
  locked: -1,
  grabbing: false,
  dragStart: null,
  peaceSince: 0,
  peaceCooldown: 0,
  pointSince: 0,
  pointer: null,           // {x,y} in screen px
  pointerTarget: null,
  lastHandSeen: 0,
  manualUntil: 0,
  gesture: '',
  lastHud: 0,
  lastExplodeUI: -1,
  hadHand: false,
};

/* the hero gate cycles the archive until you link up */
const HERO_SWITCH = 4800;
let heroNext = performance.now() + HERO_SWITCH;

/* ---------------- model + UI ---------------- */
function loadModel(index) {
  state.modelIndex = ((index % MODELS.length) + MODELS.length) % MODELS.length;
  const model = getModel(state.modelIndex);
  scene.load(model);
  scene.assemble();
  state.hover = -1; state.locked = -1; state.grabbing = false;
  scene.setHighlight(-1);
  scene.setIntensity(Number(ui.rInt.value) / 100);
  scene.setExplode(0);
  state.manualUntil = 0;

  ui.name.textContent = model.name;
  ui.sub.textContent = model.subtitle;
  ui.cat.textContent = model.category;
  ui.count.textContent = `${model.parts.length} parts`;
  ui.bExplode.classList.remove('on');
  setPartCard(-1);
  buildChips();
  pulseBanner(model.name);
}

function buildChips() {
  ui.chips.innerHTML = '';
  MODELS.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'chip' + (i === state.modelIndex ? ' on' : '');
    b.textContent = String(i + 1).padStart(2, '0') + ' // ' + (m.short || m.name);
    b.addEventListener('click', () => loadModel(i));
    ui.chips.appendChild(b);
  });
}

function setPartCard(index) {
  const part = index >= 0 ? scene.parts[index] : null;
  if (!part) {
    ui.partcard.classList.remove('live');
    ui.pcName.textContent = 'No component selected';
    ui.pcDesc.textContent = 'Point at a component, or click one, to open its file.';
    ui.pcDot.style.background = 'rgba(206,233,255,.4)';
    return;
  }
  ui.partcard.classList.add('live');
  ui.pcName.textContent = part.name;
  ui.pcDesc.textContent = part.description;
  ui.pcDot.style.background = part.color;
}

/* ---------------- dossier ---------------- */
const dEl = $('dossier');
const dTitle = $('d-title');
const dKicker = $('d-kicker');
const dLead = $('d-lead');
const dBody = $('d-body');
const dTabs = $('d-tabs');

function buildDossierTabs() {
  dTabs.innerHTML = '';
  MODELS.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'd-tab';
    b.dataset.id = m.id;
    b.textContent = String(MODELS.indexOf(m) + 1).padStart(2, '0') + ' // ' + (m.short || m.name);
    b.addEventListener('click', () => openDossier(m.id));
    dTabs.appendChild(b);
  });
}

function dossierSection(title, paragraphs) {
  const s = document.createElement('section');
  s.className = 'd-sec';
  const h = document.createElement('h4');
  h.textContent = title;
  s.appendChild(h);
  paragraphs.forEach((t) => {
    const p = document.createElement('p');
    p.textContent = t;
    s.appendChild(p);
  });
  return s;
}

function openDossier(id) {
  const model = MODELS.find((m) => m.id === id);
  const d = DOSSIERS[id];
  if (!model || !d) return;

  dTitle.textContent = model.name;
  dKicker.textContent = d.kicker;
  dLead.textContent = d.lead;
  Array.from(dTabs.children).forEach((b) => b.classList.toggle('on', b.dataset.id === id));

  dBody.innerHTML = '';
  dBody.appendChild(dossierSection('History', d.history));
  dBody.appendChild(dossierSection('How it works', d.working));

  const dl = document.createElement('dl');
  dl.className = 'd-specs';
  d.specs.forEach(([k, v]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    row.append(dt, dd);
    dl.appendChild(row);
  });
  dBody.appendChild(dl);

  dBody.scrollTop = 0;
  dEl.classList.add('open');
  dEl.setAttribute('aria-hidden', 'false');
  $('d-close').focus();
}

function closeDossier() {
  dEl.classList.remove('open');
  dEl.setAttribute('aria-hidden', 'true');
  ui.learn.focus();
}

ui.learn.addEventListener('click', () => openDossier(getModel(state.modelIndex).id));
$('d-close').addEventListener('click', closeDossier);
dEl.addEventListener('click', (e) => { if (e.target === dEl) closeDossier(); });

let toastTimer = 0;
function toast(text, ms = 1800) {
  ui.toast.textContent = text;
  ui.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('show'), ms);
}

let bannerTimer = 0;
function pulseBanner(text, ms = 1500) {
  ui.banner.textContent = text.toUpperCase();
  ui.banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => ui.banner.classList.remove('show'), ms);
}

/* ---------------- overlay ---------------- */
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const handPx = (p, w, h, ox = 0) => ({ x: (1 - p.x) * w + ox, y: p.y * h });

/* the hologram stage: rings, ticks, brackets and a slow scan sweep */
function drawStage(now) {
  const w = scene.w, h = scene.h;
  const ox = scene.offsetX || 0;
  const cx = ox + w / 2, cy = h * 0.54;
  const R = Math.min(w, h) * 0.33;
  const t = now / 1000;

  ctx.save();
  ctx.translate(cx, cy);

  const rings = [
    [1.0, 0.05, 0.1, [2, 12]],
    [1.14, -0.03, 0.075, [1, 18]],
    [1.34, 0.018, 0.06, [26, 20]],
    [1.56, -0.011, 0.045, [2, 30]],
  ];
  for (const [rr, sp, al, dash] of rings) {
    ctx.save();
    ctx.rotate(t * sp);
    ctx.setLineDash(dash);
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(95,216,255,${al})`;
    ctx.beginPath();
    ctx.arc(0, 0, R * rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.setLineDash([]);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2 + t * 0.05;
    const long = i % 6 === 0;
    const r0 = R * 1.02, r1 = R * (long ? 1.075 : 1.045);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.strokeStyle = `rgba(95,216,255,${long ? 0.22 : 0.09})`;
    ctx.lineWidth = long ? 1.2 : 1;
    ctx.stroke();
  }

  ctx.beginPath();
  const a0 = -Math.PI / 2 + t * 0.35;
  ctx.arc(0, 0, R * 1.14, a0, a0 + 0.8);
  ctx.strokeStyle = 'rgba(198,242,255,.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  const b0 = Math.PI / 2 + t * -0.24;
  ctx.arc(0, 0, R * 1.34, b0, b0 + 0.34);
  ctx.strokeStyle = 'rgba(255,77,94,.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  /* stage corner brackets */
  const bracket = (x, y, dx, dy, len = 22) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.strokeStyle = 'rgba(95,216,255,.26)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  bracket(ox + 16, 16, 1, 1);
  bracket(ox + w - 16, 16, -1, 1);
  bracket(ox + 16, h - 16, 1, -1);
  bracket(ox + w - 16, h - 16, -1, -1);

  /* slow scanline over the stage */
  const sy = ((t * 22) % (h + 160)) - 80;
  const g = ctx.createLinearGradient(0, sy - 50, 0, sy + 50);
  g.addColorStop(0, 'rgba(95,216,255,0)');
  g.addColorStop(0.5, 'rgba(95,216,255,.06)');
  g.addColorStop(1, 'rgba(95,216,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(ox, sy - 50, w, 100);
}

function drawOverlay(now) {
  const w = window.innerWidth, h = window.innerHeight;
  const ox = scene.offsetX || 0;
  if (fx.width !== Math.floor(w * devicePixelRatio) || fx.height !== Math.floor(h * devicePixelRatio)) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    fx.width = Math.floor(w * dpr); fx.height = Math.floor(h * dpr);
    fx.style.width = w + 'px'; fx.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  ctx.clearRect(0, 0, w, h);

  drawStage(now);

  const hands = engine.hands;

  if (state.skeleton) {
    for (const hand of hands) {
      const pts = hand.landmarks.map((p) => handPx(p, scene.w, scene.h, ox));
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(95,216,255,.5)';
      ctx.beginPath();
      for (const [a, b] of BONES) {
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
      }
      ctx.stroke();

      for (let i = 0; i < pts.length; i++) {
        const tip = [4, 8, 12, 16, 20].includes(i);
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, tip ? 2.8 : 1.8, 0, Math.PI * 2);
        ctx.fillStyle = tip ? 'rgba(238,252,255,.95)' : 'rgba(95,216,255,.7)';
        ctx.fill();
      }

      // targeting ring + deploy arc
      const palm = handPx(hand.palm, scene.w, scene.h, ox);
      const r = Math.max(42, Math.min(150, hand.size * h * 0.85));
      ctx.beginPath();
      ctx.arc(palm.x, palm.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(95,216,255,.24)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + now / 2600;
        ctx.beginPath();
        ctx.arc(palm.x, palm.y, r * 1.06, a, a + 0.28);
        ctx.strokeStyle = 'rgba(95,216,255,.42)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (scene.explode > 0.004) {
        ctx.beginPath();
        ctx.arc(palm.x, palm.y, r, -Math.PI / 2, -Math.PI / 2 + scene.explode * Math.PI * 2);
        ctx.strokeStyle = 'rgba(224,250,255,.95)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      if (hand.gesture === 'PINCH') {
        const a = handPx(hand.landmarks[4], scene.w, scene.h, ox);
        const b = handPx(hand.landmarks[8], scene.w, scene.h, ox);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  // labels for deployed components, nudged apart so they stay readable
  if (state.labels && state.mode !== 'idle' && scene.explode > 0.28) {
    const alpha = Math.min(1, (scene.explode - 0.28) / 0.35);
    ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    const topLimit = w <= 860 ? 122 : 92;

    const items = [];
    for (let i = 0; i < scene.parts.length; i++) {
      const s = scene.project(scene.parts[i]);
      s.x += ox;
      if (!s.visible) continue;
      const text = scene.parts[i].name.toUpperCase();
      items.push({ i, s, text, tw: ctx.measureText(text).width });
    }
    items.sort((a, b) => a.s.y - b.s.y);

    const boxes = [];
    for (const it of items) {
      if (boxes.length >= 10) break;
      const isHot = it.i === state.hover || it.i === state.locked;
      let lx = it.s.x + 16;
      if (lx + it.tw > w - 12) lx = Math.max(12, it.s.x - 16 - it.tw);
      let ly = Math.max(topLimit, Math.min(h - 18, it.s.y - 12));

      let guard = 0;
      while (guard < 18 && boxes.some((b) => Math.abs(b.ly - ly) < 13 && Math.abs(b.lx - lx) < (b.tw + it.tw) / 2 + 18)) {
        ly += 14;
        guard++;
      }
      if (ly > h - 16) continue;
      boxes.push({ lx, ly, tw: it.tw });

      const a = alpha * (isHot ? 1 : 0.62);

      ctx.beginPath();
      ctx.moveTo(it.s.x, it.s.y);
      ctx.lineTo(lx - 4, ly);
      ctx.strokeStyle = `rgba(95,216,255,${a * 0.4})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(it.s.x, it.s.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = scene.parts[it.i].color;
      ctx.globalAlpha = a;
      ctx.fill();
      ctx.globalAlpha = 1;

      // a dark backing keeps the label readable over bright point clouds
      ctx.fillStyle = `rgba(2,6,12,${a * 0.66})`;
      ctx.fillRect(lx - 3, ly - 6, it.tw + 6, 12);
      ctx.fillStyle = `rgba(233,246,255,${a})`;
      ctx.fillText(it.text, lx, ly);
    }
  }

  // target reticle on the highlighted component
  if (state.hover >= 0) {
    const s = scene.project(scene.parts[state.hover]);
    s.x += ox;
    if (s.visible) {
      ctx.strokeStyle = 'rgba(95,216,255,.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * 15, s.y + Math.sin(a) * 15);
        ctx.lineTo(s.x + Math.cos(a) * 21, s.y + Math.sin(a) * 21);
        ctx.stroke();
      }
    }
  }
}

/* ---------------- gesture -> app ---------------- */
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const wrapPi = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

function applyHands(now, dt) {
  const hands = engine.hands;
  const primary = hands[0];
  const gesture = primary ? primary.gesture : '';

  if (gesture !== state.gesture) {
    state.gesture = gesture;
    syncGestureUI();
  }

  if (!primary) {
    if (state.hadHand && now - state.lastHandSeen > 600) {
      state.hadHand = false;
      state.pointerTarget = null;
      if (state.grabbing) endGrab();
      scene.setHighlight(state.locked);
    }
    return;
  }

  state.lastHandSeen = now;
  state.hadHand = true;

  // pointer in mirrored stage space (the same space the parts are drawn in)
  const p = handPx(primary.palm, scene.w, scene.h);
  p.x -= scene.offsetX || 0;
  state.pointerTarget = p;
  if (!state.pointer) state.pointer = { ...p };
  state.pointer.x += (p.x - state.pointer.x) * Math.min(1, dt * 14);
  state.pointer.y += (p.y - state.pointer.y) * Math.min(1, dt * 14);

  // ---- deploy from openness, unless the user just moved a slider
  if (now > state.manualUntil) {
    const open = clamp01((primary.openness - 0.1) / 0.8);
    scene.setExplode(open);
    ui.bExplode.classList.toggle('on', open > 0.5);
  }

  // ---- orbit from palm motion
  if (state.pointerPrev) {
    const dx = (state.pointer.x - state.pointerPrev.x) * 0.06;
    const dy = (state.pointer.y - state.pointerPrev.y) * 0.06;
    if (Math.abs(dx) + Math.abs(dy) > 0.02) scene.rotateBy(dx, dy);
  }
  state.pointerPrev = { ...state.pointer };

  // ---- wrist roll -> tilt
  scene.setTilt(Math.max(-0.6, Math.min(0.6, wrapPi(Math.PI - primary.roll))));

  // ---- hover / lock
  const hovered = scene.pick(state.pointer.x, state.pointer.y, 130);
  state.hover = hovered;
  if (!state.grabbing) scene.setHighlight(hovered >= 0 ? hovered : state.locked);

  if (gesture === 'POINT' && hovered >= 0) {
    if (state.pointSince === 0) state.pointSince = now;
    if (now - state.pointSince > 380 && state.locked !== hovered) {
      state.locked = hovered;
      setPartCard(hovered);
    }
  } else {
    state.pointSince = 0;
  }

  // ---- pinch grabs a component
  if (gesture === 'PINCH') {
    if (!state.grabbing) {
      const target = hovered >= 0 ? hovered : state.locked;
      if (target >= 0 && primary.pinch < 0.3) {
        state.grabbing = true;
        scene.grab(target);
        state.locked = target;
        setPartCard(target);
        state.dragPrev = { ...state.pointer };
      }
    } else if (state.dragPrev) {
      scene.dragBy(state.pointer.x - state.dragPrev.x, state.pointer.y - state.dragPrev.y);
      state.dragPrev = { ...state.pointer };
    }
  } else if (state.grabbing) {
    endGrab();
  }

  // ---- two hands: zoom apart, and hold the deploy level
  if (hands.length === 2) {
    const span = engine.span || Math.hypot(hands[0].palm.x - hands[1].palm.x, hands[0].palm.y - hands[1].palm.y);
    const base = scene.baseDist || 7.6;
    const dist = base * (1.32 - clamp01((span - 0.18) / 0.52) * 0.72);
    scene.distTarget += (dist - scene.distTarget) * Math.min(1, dt * 6);
    scene.setExplode(Math.max(scene.explodeTarget, 0.55));
  }

  // ---- peace sign: next entry, with a short hold so it never misfires
  if (gesture === 'PEACE') {
    if (!state.peaceSince) state.peaceSince = now;
    if (now - state.peaceSince > 320 && now > state.peaceCooldown) {
      state.peaceCooldown = now + 1400;
      state.peaceSince = 0;
      loadModel(state.modelIndex + 1);
      toast('Next archive entry');
    }
  } else {
    state.peaceSince = 0;
  }
}

function endGrab() {
  scene.release();
  state.grabbing = false;
  state.dragPrev = null;
}

function syncGestureUI() {
  const g = state.gesture || (state.mode === 'mouse' ? 'MOVE' : '');
  ui.gestItems.forEach((li) => li.classList.toggle('on', li.dataset.g === g));
}

/* ---------------- HUD ---------------- */
function syncHud(now) {
  if (now - state.lastHud < 90) return;
  state.lastHud = now;

  ui.track.textContent = state.mode === 'camera' ? (tracker.landmarker ? 'Live' : 'Linking') : state.mode === 'mouse' ? 'Manual' : 'Off';
  ui.hands.textContent = String(engine.hands.length);

  const pct = Math.round(scene.explode * 100);
  if (pct !== state.lastExplodeUI) {
    state.lastExplodeUI = pct;
    ui.vExplode.textContent = pct + '%';
    if (now > state.manualUntil) ui.rExplode.value = String(pct);
    ui.rExplode.style.setProperty('--fill', pct + '%');
  }
  const ipct = Math.round(scene.intensity * 100);
  ui.vInt.textContent = ipct + '%';
  ui.rInt.style.setProperty('--fill', ((ipct - 30) / 120) * 100 + '%');

  if (state.gesture) {
    const label = { OPEN: 'Open', FIST: 'Fist', POINT: 'Point', PINCH: 'Pinch', PEACE: 'Peace', MOVE: 'Move', TWO: 'Two hands' }[state.gesture] || '';
    if (label) ui.banner.textContent = label.toUpperCase();
  }
}

/* ---------------- loop ---------------- */
let prev = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
  prev = now;

  if (state.mode === 'camera' && tracker.landmarker) {
    const res = tracker.detect(video, now);
    if (res) engine.process(res);
    else if (now - state.lastHandSeen > 900) engine.hands = [];
    applyHands(now, dt);
  }

  if (state.mode === 'mouse' && state.hover >= 0) scene.setHighlight(state.hover);

  // the hero gate rotates through the archive until you take control
  if (state.mode === 'idle' && now > heroNext) {
    heroNext = now + HERO_SWITCH;
    loadModel(state.modelIndex + 1);
  }

  scene.update(dt);
  scene.render();
  drawOverlay(now);
  syncHud(now);
}

/* ---------------- camera / mouse boot ---------------- */
async function startCamera() {
  btnCam.disabled = true;
  btnMouse.disabled = true;
  startMsg.textContent = 'Requesting camera…';

  try {
    await tracker.openCamera(video);
  } catch (err) {
    console.warn(err);
    startMsg.textContent = cameraError(err);
    btnCam.disabled = false;
    btnMouse.disabled = false;
    return;
  }

  state.mode = 'camera';
  video.classList.toggle('on', state.feed);
  startMsg.textContent = 'Loading hand model…';

  try {
    await tracker.init((msg) => { startMsg.textContent = msg; });
  } catch (err) {
    console.warn(err);
    startMsg.textContent = 'Hand model unavailable — the hologram still works with the mouse.';
    state.mode = 'mouse';
    setTimeout(hideGate, 1400);
    btnCam.disabled = false;
    btnMouse.disabled = false;
    return;
  }

  hideGate();
  ui.tFeed.classList.toggle('on', state.feed);
  scene.assemble();
  toast('Point at a component, then pinch to pull it out');
  syncGestureUI();
}

btnCam.addEventListener('click', startCamera);
btnMouse.addEventListener('click', () => {
  state.mode = 'mouse';
  hideGate();
  scene.assemble();
  syncGestureUI();
  toast('Manual control — drag to orbit, click a component');
});

/* ---------------- mouse + keyboard ---------------- */
let pointerDown = null;

const localPoint = (e) => {
  const r = sceneCanvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

sceneCanvas.addEventListener('pointerdown', (e) => {
  pointerDown = { x: e.clientX, y: e.clientY, moved: 0 };
  sceneCanvas.setPointerCapture(e.pointerId);
});

sceneCanvas.addEventListener('pointermove', (e) => {
  if (pointerDown) {
    const dx = e.clientX - pointerDown.x;
    const dy = e.clientY - pointerDown.y;
    pointerDown.moved += Math.abs(dx) + Math.abs(dy);
    scene.rotateBy(dx * 0.055, dy * 0.055);
    pointerDown.x = e.clientX;
    pointerDown.y = e.clientY;
    state.hover = -1;
  } else if (state.mode !== 'camera') {
    const l = localPoint(e);
    state.hover = scene.pick(l.x, l.y, 90);
  }
});

sceneCanvas.addEventListener('pointerup', (e) => {
  if (pointerDown && pointerDown.moved < 6) {
    const l = localPoint(e);
    const hit = scene.pick(l.x, l.y, 110);
    state.locked = hit;
    scene.setHighlight(hit);
    setPartCard(hit);
    if (hit >= 0) {
      scene.grab(hit);
      setTimeout(() => scene.release(), 10);
    }
  }
  pointerDown = null;
});

sceneCanvas.addEventListener('pointerleave', () => {
  if (state.mode !== 'camera') { state.hover = -1; scene.setHighlight(state.locked); }
});

sceneCanvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  scene.zoom(Math.sign(e.deltaY) * 0.55);
}, { passive: false });

/* ---------------- panel ---------------- */
ui.rExplode.addEventListener('input', () => {
  const v = Number(ui.rExplode.value) / 100;
  state.manualUntil = performance.now() + 2500;
  scene.setExplode(v);
  ui.bExplode.classList.toggle('on', v > 0.5);
});

ui.rInt.addEventListener('input', () => {
  scene.setIntensity(Number(ui.rInt.value) / 100);
});

ui.bExplode.addEventListener('click', () => {
  const on = scene.explodeTarget < 0.5;
  state.manualUntil = performance.now() + 2500;
  scene.setExplode(on ? 1 : 0);
  ui.bExplode.classList.toggle('on', on);
});

ui.bSpin.addEventListener('click', () => {
  scene.spin = !scene.spin;
  ui.bSpin.classList.toggle('on', scene.spin);
});

ui.bReset.addEventListener('click', () => {
  scene.reset();
  state.locked = -1;
  setPartCard(-1);
  toast('View recentred');
});

ui.bNext.addEventListener('click', () => loadModel(state.modelIndex + 1));

/* ---------------- toolbar ---------------- */
ui.tFeed.addEventListener('click', () => {
  state.feed = !state.feed;
  ui.tFeed.classList.toggle('on', state.feed);
  video.classList.toggle('on', state.feed && state.mode === 'camera');
});

ui.tSkel.addEventListener('click', () => {
  state.skeleton = !state.skeleton;
  ui.tSkel.classList.toggle('on', state.skeleton);
});

ui.tLabels.addEventListener('click', () => {
  state.labels = !state.labels;
  ui.tLabels.classList.toggle('on', state.labels);
});

ui.tFull.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
});

/* ---------------- keyboard ---------------- */
window.addEventListener('keydown', (e) => {
  if (dEl.classList.contains('open')) {
    if (e.key === 'Escape') closeDossier();
    return;
  }
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    ui.bExplode.click();
  } else if (e.key === 'ArrowRight') loadModel(state.modelIndex + 1);
  else if (e.key === 'ArrowLeft') loadModel(state.modelIndex - 1);
  else if (e.key.toLowerCase() === 'r') { scene.reset(); setPartCard(-1); }
  else if (/^[1-4]$/.test(e.key)) loadModel(Number(e.key) - 1);
});

/* ---------------- resize ---------------- */
window.addEventListener('resize', () => {
  scene.resize();
});

/* ---------------- go ---------------- */
scene.setIntensity(Number(ui.rInt.value) / 100);
buildDossierTabs();
loadModel(0);
ui.rExplode.style.setProperty('--fill', '0%');
requestAnimationFrame(frame);

// A camera already granted for this origin starts without the gate.
if (navigator.permissions && navigator.permissions.query) {
  navigator.permissions.query({ name: 'camera' })
    .then((p) => { if (p.state === 'granted') startCamera(); })
    .catch(() => {});
}
