import * as THREE from 'three';

/* The hologram is drawn the traditional way: as a glowing line drawing.
   Every part arrives as a wire grid — vertex positions plus an edge index.
   The vertex shader places those vertices exactly the way the old point cloud
   was placed (base position + explode direction + mid-flight scatter), so the
   deploy animation, picking, grabbing and the hand gestures all behave as
   before. Two additive halo passes with a sub-pixel vertex scatter sit under
   the crisp strokes to give the lines their glow. */

const VERT = /* glsl */ `
precision highp float;
uniform float uExplode;
uniform float uIntensity;
uniform float uHighlight;
uniform float uDist;
uniform float uTime;
uniform float uDepthScale;
uniform vec3  uOffset;
uniform vec3  uFacing;
attribute vec3 aBase;
attribute vec3 aDir;
attribute vec3 aRand;
varying float vGlow;
void main(){
  float e = uExplode * uIntensity;
  float mid = sin(uExplode * 3.14159265);
  vec3 p = aBase + aDir * e * uDist + aRand * mid * 0.1;
  p += uOffset;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // a slow scan rises through the hologram, so the lines are never dead flat
  float sweep = 0.5 + 0.5 * sin(p.y * 4.2 + uTime * 1.5 + aRand.y * 4.0);
  // the near side of the model is drawn brighter than the far side, which keeps
  // the silhouette readable even though every line is see-through
  float dep = clamp(dot(p, uFacing) * uDepthScale, -1.0, 1.0);
  vGlow = ((0.62 + 0.38 * sweep) * (0.86 + aRand.x * 0.4) + uHighlight * 0.85)
        * (0.55 + 0.45 * (dep * 0.5 + 0.5));
}
`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec3  uColor;
uniform float uFade;
uniform float uHighlight;
varying float vGlow;
void main(){
  vec3 c = uColor * (0.45 + vGlow);
  c += vec3(0.42, 0.72, 1.0) * uHighlight * 0.3;
  gl_FragColor = vec4(c, uFade);
}
`;

const HALO_VERT = /* glsl */ `
precision highp float;
uniform float uExplode;
uniform float uIntensity;
uniform float uDist;
uniform vec2  uSpread;
uniform vec3  uOffset;
attribute vec3 aBase;
attribute vec3 aDir;
attribute vec3 aRand;
void main(){
  float e = uExplode * uIntensity;
  float mid = sin(uExplode * 3.14159265);
  vec3 p = aBase + aDir * e * uDist + aRand * mid * 0.1;
  p += uOffset;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_Position.xy += aRand.xy * uSpread * gl_Position.w;
}
`;

const HALO_FRAG = /* glsl */ `
precision highp float;
uniform vec3  uGlowColor;
uniform float uFade;
void main(){
  gl_FragColor = vec4(uGlowColor, uFade * 0.22);
}
`;

export class HoloScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.glow = new THREE.Scene();
    this.glowGroup = new THREE.Group();
    this.glow.add(this.glowGroup);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 0, 7.6);
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._time = { value: 0 };
    this._spread = { value: new THREE.Vector2() };
    this._facing = { value: new THREE.Vector3(0, 0, 1) };
    this._depth = { value: 1 };
    this._invQ = new THREE.Quaternion();
    this.haloPasses = [2.8, 1.4];

    this.parts = [];
    this.explode = 0;
    this.explodeTarget = 0;
    this.intensity = 1;
    this.spin = true;
    this.rotVel = new THREE.Vector2();
    this.tilt = 0;
    this.tiltTarget = 0;
    this.dist = 7.6;
    this.distTarget = 7.6;
    this.highlight = -1;
    this.grabbed = -1;
    this.w = 1;
    this.h = 1;
    this._p = new THREE.Vector3();
    this.assembling = 0;
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    // on narrow screens the control panel docks at the bottom, so the stage
    // only gets the space above it
    const panelH = w <= 860 ? Math.min(h * 0.46, 430) : 0;
    const panelW = w > 860 ? 322 : 0;
    const stageH = Math.max(240, h - panelH);
    const stageW = Math.max(280, w - panelW);
    this.w = stageW; this.h = stageH;
    this.offsetX = panelW;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // the 3D stage starts beside the panel so the model is never hidden behind it
    this.canvas.style.left = panelW + 'px';
    this.canvas.style.width = stageW + 'px';
    this.canvas.style.height = stageH + 'px';
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(stageW, stageH, false);
    this.camera.aspect = stageW / stageH;
    this.camera.updateProjectionMatrix();
    if (this.radius) this.fit();
  }

  /** pull the camera back until the model (and its exploded spread) fits */
  fit() {
    const vFov = (this.camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const expl = this.explodeDist || 1.6;
    const hw = this.halfW || this.radius || 1;
    const hh = this.halfH || this.radius || 1;
    // frame from the real extents plus the deployed spread, so nothing leaves the stage
    const dist = Math.max(
      (hh + expl) / Math.tan(vFov / 2),
      (hw + expl) / Math.tan(hFov / 2),
    ) * 1.12;
    this.baseDist = Math.min(26, Math.max(4.6, dist));
    this.dist = this.baseDist;
    this.distTarget = this.baseDist;
    this.camera.position.z = this.baseDist;
  }

  load(model) {
    for (const p of this.parts) {
      this.group.remove(p.mesh);
      this.glowGroup.remove(p.halo);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      p.halo.material.dispose();
    }
    this.parts = [];
    this.group.rotation.set(0, 0, 0);
    this.explode = this.explodeTarget = 0;
    this.highlight = -1;
    this.grabbed = -1;

    // measure first: the model is centred on the origin and framed from its
    // real extents, so tall figures and wide discs both fill the stage
    let mnx = Infinity, mny = Infinity, mnz = Infinity;
    let mxx = -Infinity, mxy = -Infinity, mxz = -Infinity;
    for (const part of model.parts) {
      for (const inst of part.instances) {
        const c = inst.cloud;
        for (let i = 0; i < c.length; i += 3) {
          if (c[i] < mnx) mnx = c[i];
          if (c[i] > mxx) mxx = c[i];
          if (c[i + 1] < mny) mny = c[i + 1];
          if (c[i + 1] > mxy) mxy = c[i + 1];
          if (c[i + 2] < mnz) mnz = c[i + 2];
          if (c[i + 2] > mxz) mxz = c[i + 2];
        }
      }
    }
    const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, cz = (mnz + mxz) / 2;
    this.halfW = Math.max(mxx - cx, cx - mnx);
    this.halfH = Math.max(mxy - cy, cy - mny);
    this.halfD = Math.max(mxz - cz, cz - mnz);

    model.parts.forEach((part, idx) => {
      let total = 0;
      let edges = 0;
      for (const inst of part.instances) {
        total += inst.cloud.length / 3;
        if (inst.lines) edges += inst.lines.length;
      }

      const aBase = new Float32Array(total * 3);
      const aDir = new Float32Array(total * 3);
      const aRand = new Float32Array(total * 3);
      const index = new Uint32Array(edges);
      const centroid = new THREE.Vector3();
      const dir = new THREE.Vector3();
      let o = 0, e = 0, vo = 0;

      for (const inst of part.instances) {
        const c = inst.cloud;
        const d = inst.dir;
        const nPts = c.length / 3;
        for (let i = 0; i < c.length; i += 3) {
          const bx = c[i] - cx, by = c[i + 1] - cy, bz = c[i + 2] - cz;
          aBase[o] = bx; aBase[o + 1] = by; aBase[o + 2] = bz;
          aDir[o] = d[0]; aDir[o + 1] = d[1]; aDir[o + 2] = d[2];
          aRand[o] = Math.random() - 0.5;
          aRand[o + 1] = Math.random() - 0.5;
          aRand[o + 2] = Math.random() - 0.5;
          centroid.x += bx; centroid.y += by; centroid.z += bz;
          o += 3;
        }
        if (inst.lines) {
          for (let i = 0; i < inst.lines.length; i++) index[e + i] = inst.lines[i] + vo;
          e += inst.lines.length;
        }
        dir.x += d[0] * nPts; dir.y += d[1] * nPts; dir.z += d[2] * nPts;
        vo += nPts;
      }
      centroid.divideScalar(Math.max(1, total));
      dir.divideScalar(Math.max(1, total)).normalize();

      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(aBase, 3);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('aBase', posAttr);
      geo.setAttribute('aDir', new THREE.BufferAttribute(aDir, 3));
      geo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 3));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      geo.boundingSphere = new THREE.Sphere(centroid.clone(), 3.2);

      // every part becomes hologram blue, but it keeps the brightness it had:
      // a white star or a lit lens still reads brighter than a deep blue panel
      const src = new THREE.Color(part.color);
      const lum = src.r * 0.299 + src.g * 0.587 + src.b * 0.114;
      const tint = new THREE.Color(0x3fd2ff).multiplyScalar(0.72 + lum * 1.5);
      const glowTint = new THREE.Color(0x2ea8ff).multiplyScalar(0.6 + lum * 0.7);

      const uniforms = {
        uExplode: { value: 0 },
        uIntensity: { value: this.intensity },
        uHighlight: { value: 0 },
        uDist: { value: 1.6 },
        uOffset: { value: new THREE.Vector3() },
        uTime: this._time,
        uSpread: this._spread,
        uFacing: this._facing,
        uDepthScale: this._depth,
        uColor: { value: tint },
        uGlowColor: { value: glowTint },
        uFade: { value: 1 },
      };

      const mat = new THREE.ShaderMaterial({
        uniforms, vertexShader: VERT, fragmentShader: FRAG,
        transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const haloMat = new THREE.ShaderMaterial({
        uniforms, vertexShader: HALO_VERT, fragmentShader: HALO_FRAG,
        transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending,
      });

      const mesh = new THREE.LineSegments(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 10 + idx;
      this.group.add(mesh);

      const halo = new THREE.LineSegments(geo, haloMat);
      halo.frustumCulled = false;
      halo.renderOrder = 9 + idx;
      this.glowGroup.add(halo);

      this.parts.push({
        mesh, halo, uniforms, centroid, dir,
        name: part.name, description: part.description, color: part.color,
        offset: new THREE.Vector3(), offsetTarget: new THREE.Vector3(),
      });
    });

    let radius = 1;
    for (const p of this.parts) {
      const pos = p.mesh.geometry.getAttribute('aBase').array;
      for (let i = 0; i < pos.length; i += 3) {
        const d = pos[i] * pos[i] + pos[i + 1] * pos[i + 1] + pos[i + 2] * pos[i + 2];
        if (d > radius * radius) radius = Math.sqrt(d);
      }
    }
    this.radius = radius;
    this._depth.value = 1 / Math.max(0.4, this.halfD * 1.1);
    // parts travel further on big models, so the spread looks the same either way
    this.explodeDist = Math.min(1.95, Math.max(0.85, radius * 0.5));
    for (const p of this.parts) p.uniforms.uDist.value = this.explodeDist;
    this.fit();
  }

  /** hologram boot: the strokes fly in from their deployed positions and lock up */
  assemble() {
    this.explode = 1.15;
    this.explodeTarget = 0;
    this.assembling = 1.7;
    this.group.rotation.set(0.14, -0.7, 0);
    this.rotVel.set(0, 0.7);
  }

  setExplode(v) { this.explodeTarget = THREE.MathUtils.clamp(v, 0, 1); }
  setIntensity(v) { this.intensity = v; for (const p of this.parts) p.uniforms.uIntensity.value = v; }
  rotateBy(dx, dy) { this.rotVel.x += dy * 0.55; this.rotVel.y += dx * 0.55; }
  setTilt(t) { this.tiltTarget = THREE.MathUtils.clamp(t, -0.6, 0.6); }
  zoom(delta) {
    const base = this.baseDist || 7.6;
    this.distTarget = THREE.MathUtils.clamp(this.distTarget + delta, base * 0.55, base * 1.6);
  }

  reset() {
    this.group.rotation.set(0, 0, 0);
    this.rotVel.set(0, 0);
    this.tilt = this.tiltTarget = 0;
    this.distTarget = this.baseDist || 7.6;
    this.grabbed = -1;
    this.highlight = -1;
    for (const p of this.parts) { p.offset.set(0, 0, 0); p.offsetTarget.set(0, 0, 0); }
    this.update(0.016);
  }

  setHighlight(i) {
    if (this.highlight === i) return;
    this.highlight = i;
    this.parts.forEach((p, idx) => { p.uniforms.uHighlight.value = idx === i ? 1 : 0; });
  }

  grab(i) {
    this.grabbed = i;
    this.setHighlight(i);
    if (i >= 0) this.parts[i].offsetTarget.set(0, 0, 0);
  }

  release() {
    if (this.grabbed >= 0) this.parts[this.grabbed].offsetTarget.set(0, 0, 0);
    this.grabbed = -1;
  }

  /** move a grabbed part by a screen-space delta, converted to model space */
  dragBy(dxPx, dyPx) {
    const i = this.grabbed;
    if (i < 0) return;
    const part = this.parts[i];
    const world = this.projectWorld(part);
    const perPx = (2 * world.depth * Math.tan((this.camera.fov * Math.PI) / 360)) / this.h;
    const v = this._p.set(dxPx * perPx, -dyPx * perPx, 0);
    v.applyQuaternion(this.camera.quaternion);
    v.applyQuaternion(this.group.quaternion.clone().invert());
    part.offsetTarget.add(v);
  }

  /** world position of a part's centre at the current explode amount */
  projectWorld(part) {
    const p = new THREE.Vector3().copy(part.centroid);
    p.addScaledVector(part.dir, this.explode * this.intensity * (this.explodeDist || 1.6));
    p.add(part.offset);
    this.group.localToWorld(p);
    const depth = this.camera.position.distanceTo(p);
    return { point: p, depth };
  }

  project(part) {
    const { point } = this.projectWorld(part);
    const v = point.project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.w,
      y: (-v.y * 0.5 + 0.5) * this.h,
      z: v.z,
      visible: v.z < 1 && v.z > -1,
    };
  }

  pick(x, y, maxPx = 120) {
    let best = -1, bestD = maxPx;
    for (let i = 0; i < this.parts.length; i++) {
      const s = this.project(this.parts[i]);
      if (!s.visible) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  update(dt) {
    const k = Math.min(1, dt * 7);
    if (this.assembling > 0) this.assembling -= dt;
    // slow, deliberate convergence while the hologram is booting
    this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * (this.assembling > 0 ? 2.0 : 5.5));
    this.dist += (this.distTarget - this.dist) * Math.min(1, dt * 5);
    this.tilt += (this.tiltTarget - this.tilt) * Math.min(1, dt * 6);
    this._time.value += dt;

    if (this.spin && this.grabbed < 0) this.group.rotation.y += dt * 0.1;
    this.group.rotation.y += this.rotVel.y * dt;
    this.group.rotation.x += this.rotVel.x * dt;
    this.group.rotation.x = THREE.MathUtils.clamp(this.group.rotation.x, -1.1, 1.1);
    this.rotVel.multiplyScalar(1 - Math.min(1, dt * 4.5));
    this.group.rotation.z += (this.tilt - this.group.rotation.z) * k;
    this._invQ.copy(this.group.quaternion).invert();
    this._facing.value.set(0, 0, 1).applyQuaternion(this._invQ);

    this.camera.position.z += (this.dist - this.camera.position.z) * Math.min(1, dt * 5);

    for (const p of this.parts) {
      p.uniforms.uExplode.value = this.explode;
      p.offset.lerp(p.offsetTarget, Math.min(1, dt * 9));
      p.uniforms.uOffset.value.copy(p.offset);
    }
  }

  render() {
    this.glowGroup.position.copy(this.group.position);
    this.glowGroup.quaternion.copy(this.group.quaternion);
    this.glowGroup.scale.copy(this.group.scale);

    this.renderer.render(this.scene, this.camera);

    // soft additive passes, scattered a pixel or two, read as the line glow
    for (const px of this.haloPasses) {
      this._spread.value.set((px * 2) / this.w, (px * 2) / this.h);
      this.renderer.render(this.glow, this.camera);
    }
  }
}
