import * as THREE from "three";
import { Q, reducedMotion } from "../lib/quality";

export function makeRenderer(host: HTMLElement, opts: { alpha?: boolean; shadows?: boolean } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: opts.alpha ?? true, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(devicePixelRatio, Q.dpr));
  r.setSize(host.clientWidth, host.clientHeight);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.95;
  r.shadowMap.enabled = !!opts.shadows && Q.shadows;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(0x000000, 0);
  host.appendChild(r.domElement);
  return r;
}

/** Warm golden-hour reflections without loading an HDR file. */
export function warmEnvironment(r: THREE.WebGLRenderer, night = false) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: night ? 0x2a2433 : 0xe9dcc4, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(night ? 2.2 : 7, night ? 1.6 : 5.6, night ? 1 : 3.6), side: THREE.DoubleSide }));
  sun.position.set(-7, 9, 6); sun.lookAt(0, 0, 0); s.add(sun);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.3), side: THREE.DoubleSide }));
  fill.position.set(9, 2, 5); fill.lookAt(0, 0, 0); s.add(fill);
  const pm = new THREE.PMREMGenerator(r);
  const tex = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  return tex;
}

export function goldenLights(scene: THREE.Scene, shadows = false) {
  const sun = new THREE.DirectionalLight(0xffd9a0, 2.6);
  sun.position.set(-5, 7, 6);
  if (shadows && Q.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
  }
  scene.add(sun);
  const back = new THREE.DirectionalLight(0xffc46b, 1.6); // rim light through the petals
  back.position.set(3, 4, -6);
  scene.add(back);
  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x6b6a45, 0.65));
  return { sun, back };
}

/** Round sprite texture for dust and pollen. */
export function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function makeDust(count: number, box: [number, number, number], color = 0xffd98a, size = 0.06) {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * box[0];
    pos[i * 3 + 1] = (Math.random() - 0.5) * box[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * box[2];
    seed[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dotTexture(), color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  const update = (dt: number, t: number, speed = 1) => {
    if (reducedMotion) return;
    const p = g.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      p[i * 3 + 1] += dt * (0.05 + seed[i] * 0.09) * speed;
      p[i * 3] += Math.sin(t * 0.35 + seed[i] * 30) * 0.002 * speed;
      if (p[i * 3 + 1] > box[1] / 2) p[i * 3 + 1] = -box[1] / 2;
    }
    g.attributes.position.needsUpdate = true;
  };
  return { points: pts, update };
}

/**
 * Runs a render loop only while the host is on screen and the tab is visible.
 * Returns a stop function.
 */
export function runWhenVisible(host: HTMLElement, frame: (dt: number, t: number) => void) {
  let visible = false, raf = 0, last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(dt, now / 1000);
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }, { rootMargin: "120px" });
  io.observe(host);
  const vis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", vis);
  return () => { stop(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
}

export function onResize(host: HTMLElement, r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, after?: () => void) {
  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    after?.();
  });
  ro.observe(host);
  return () => ro.disconnect();
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

/** Simple drag-to-orbit with damping, for touch and mouse. */
export function dragOrbit(el: HTMLElement, o: { yaw: number; pitch: number; minPitch?: number; maxPitch?: number; onTap?: (e: PointerEvent) => void }) {
  const s = { yaw: o.yaw, pitch: o.pitch, ty: o.yaw, tp: o.pitch, dragging: false, moved: 0 };
  let lx = 0, ly = 0, id = -1;
  el.style.touchAction = "pan-y";
  el.addEventListener("pointerdown", (e) => { id = e.pointerId; s.dragging = true; s.moved = 0; lx = e.clientX; ly = e.clientY; });
  el.addEventListener("pointermove", (e) => {
    if (!s.dragging || e.pointerId !== id) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    s.moved += Math.abs(dx) + Math.abs(dy);
    if (Math.abs(dx) > Math.abs(dy) * 0.6) {
      if (s.moved > 6) el.setPointerCapture(e.pointerId);
      s.ty -= dx * 0.006;
      s.tp = Math.max(o.minPitch ?? -0.2, Math.min(o.maxPitch ?? 0.6, s.tp + dy * 0.003));
    }
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    s.dragging = false;
    if (s.moved < 8) o.onTap?.(e);
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", () => { s.dragging = false; });
  const step = (dt: number) => {
    const k = 1 - Math.pow(0.001, dt);
    s.yaw += (s.ty - s.yaw) * k;
    s.pitch += (s.tp - s.pitch) * k;
  };
  return { s, step };
}
