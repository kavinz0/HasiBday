import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { birthdayConfig as C } from "../config";
import { Q, reducedMotion } from "../lib/quality";
import { makeRenderer, warmEnvironment, dotTexture, runWhenVisible, onResize, webglAvailable, dragOrbit } from "../three/common";
import { buildLadybug } from "../three/ladybug";
import { Bug } from "./Bits";

export default function Cake() {
  const host = useRef<HTMLDivElement>(null);
  const wishRef = useRef<() => void>(() => {});
  const [wished, setWished] = useState(false);
  const [noGL] = useState(() => !webglAvailable());

  useEffect(() => {
    if (noGL) return;
    const el = host.current!;
    let cleanup = () => {}, built = false;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !built) { built = true; cleanup = build(el, wishRef); } }, { rootMargin: "400px" });
    io.observe(el);
    return () => { io.disconnect(); cleanup(); };
  }, [noGL]);

  const wish = () => { wishRef.current(); setWished(true); setTimeout(() => setWished(false), 5200); };
  return (
    <section id="cake" className="band cake-sec">
      <div className="wrap cake-grid">
        <header className="sec-head left">
          <Bug className="head-bug" />
          <h2>Thirteen candles, one wish</h2>
          <p>A sunflower cake for {C.firstName}. Drag to turn it around, then make a wish.</p>
          <button className="btn gold" onClick={wish} disabled={wished}>{wished ? "Wish made" : "Make a wish"}</button>
          <p className="wish-note" role="status">{wished ? `Wishing ${C.firstName} the happiest thirteen.` : ""}</p>
        </header>
        <div className="cake-stage" ref={host} data-perch="bl">
          {noGL && <p className="nogl">The 3D cake needs 3D graphics, which this browser has turned off.</p>}
        </div>
      </div>
    </section>
  );
}

function miniSunflower() {
  const g = new THREE.Group();
  const pm = new THREE.MeshStandardMaterial({ color: 0xe8be4d, roughness: 0.6 });
  const pg = new THREE.SphereGeometry(1, 10, 6);
  for (let i = 0; i < 12; i++) {
    const p = new THREE.Mesh(pg, pm);
    const a = (i / 12) * Math.PI * 2;
    p.scale.set(0.055, 0.02, 0.022);
    p.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0);
    p.rotation.z = a;
    g.add(p);
  }
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshStandardMaterial({ color: 0x4a2c12, roughness: 0.9 }));
  c.scale.z = 0.5;
  g.add(c);
  return g;
}

function build(el: HTMLElement, wishRef: React.MutableRefObject<() => void>) {
  const r = makeRenderer(el, { shadows: true });
  const scene = new THREE.Scene();
  scene.environment = warmEnvironment(r);
  const key = new THREE.DirectionalLight(0xffe2b8, 2.2);
  key.position.set(-3, 6, 4);
  key.castShadow = Q.shadows;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const hemi = new THREE.HemisphereLight(0xfff3dc, 0x8a7a5a, 0.6);
  scene.add(hemi);
  const glow = new THREE.PointLight(0xffa640, 1.2, 6, 1.6);
  glow.position.set(0, 2.2, 0);
  scene.add(glow);

  const cake = new THREE.Group();
  scene.add(cake);
  const cream = new THREE.MeshPhysicalMaterial({ color: 0xfbf3e4, roughness: 0.72, sheen: 0.6, sheenColor: new THREE.Color(0xfff6e0) });
  const butter = new THREE.MeshPhysicalMaterial({ color: 0xf5e3b8, roughness: 0.6, sheen: 0.4 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.8, 0.1, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
  plate.position.y = 0.05;
  plate.receiveShadow = true;
  cake.add(plate);
  const tier = (rad: number, h: number, y: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 72), cream);
    m.position.y = y + h / 2;
    m.castShadow = m.receiveShadow = true;
    cake.add(m);
    const n = Math.round(rad * 30);
    const bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 10, 8), butter, n * 2);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      o.position.set(Math.cos(a) * rad, y + h, Math.sin(a) * rad); o.scale.set(1, 0.8, 1); o.updateMatrix(); bead.setMatrixAt(i, o.matrix);
      o.position.set(Math.cos(a) * rad, y + 0.05, Math.sin(a) * rad); o.updateMatrix(); bead.setMatrixAt(n + i, o.matrix);
    }
    cake.add(bead);
    return y + h;
  };
  const t1 = tier(1.4, 1.05, 0.1);
  const t2 = tier(0.95, 0.8, t1);
  /* yellow florals around the bottom tier */
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const f = miniSunflower();
    f.scale.setScalar(i % 2 ? 1.4 : 1.1);
    f.position.set(Math.cos(a) * 1.42, 0.6 + (i % 2) * 0.18, Math.sin(a) * 1.42);
    f.lookAt(Math.cos(a) * 3, f.position.y, Math.sin(a) * 3);
    cake.add(f);
  }
  const topF = miniSunflower();
  topF.scale.setScalar(2.4);
  topF.rotation.x = -Math.PI / 2;
  topF.position.set(0, t2 + 0.02, 0);
  cake.add(topF);
  const lb = buildLadybug();
  lb.bug.scale.setScalar(0.17);
  lb.bug.position.set(0.55, t1 + 0.04, 1.12);
  lb.bug.rotation.y = 2.4;
  cake.add(lb.bug);

  /* thirteen candles with soft flames */
  const candleTex = (() => {
    const c = document.createElement("canvas"); c.width = 32; c.height = 128;
    const x = c.getContext("2d")!; x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 32, 128);
    x.strokeStyle = "#E8BE4D"; x.lineWidth = 7;
    for (let k = -2; k < 8; k++) { x.beginPath(); x.moveTo(0, k * 20); x.lineTo(32, k * 20 + 26); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const candleG = new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10);
  const candleM = new THREE.MeshStandardMaterial({ map: candleTex, roughness: 0.5 });
  const flameM = new THREE.SpriteMaterial({ map: dotTexture(), color: 0xff8a1e, transparent: true, opacity: 0.8, depthWrite: false });
  const coreM = new THREE.MeshBasicMaterial({ color: 0xffc55a });
  const flames: { s: THREE.Sprite; core: THREE.Mesh; ph: number }[] = [];
  for (let i = 0; i < C.age; i++) {
    const a = (i / C.age) * Math.PI * 2, rr = i % 2 ? 0.7 : 0.62;
    const cd = new THREE.Mesh(candleG, candleM);
    cd.position.set(Math.cos(a) * rr, t2 + 0.21, Math.sin(a) * rr);
    cd.castShadow = true;
    cake.add(cd);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), coreM);
    core.scale.y = 2;
    core.position.set(cd.position.x, t2 + 0.48, cd.position.z);
    cake.add(core);
    const s = new THREE.Sprite(flameM);
    s.scale.set(0.22, 0.32, 1);
    s.position.copy(core.position);
    cake.add(s);
    flames.push({ s, core, ph: Math.random() * 6 });
  }

  /* golden sparkles for the wish */
  const NS = Q.dust;
  const sp = new Float32Array(NS * 3), sv = new Float32Array(NS * 3);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const sparkles = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.07, map: dotTexture(), color: 0xffd36b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(sparkles);
  let wishT = -1;
  wishRef.current = () => {
    wishT = 0;
    for (let i = 0; i < NS; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.random() * 0.7;
      sp.set([Math.cos(a) * rr, t2 + 0.5, Math.sin(a) * rr], i * 3);
      sv.set([(Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 1.1, (Math.random() - 0.5) * 0.6], i * 3);
    }
  };

  const cam = new THREE.PerspectiveCamera(34, el.clientWidth / el.clientHeight, 0.1, 50);
  const orbit = dragOrbit(el, { yaw: 0.4, pitch: 0.32, minPitch: 0.1, maxPitch: 0.6 });
  const stopResize = onResize(el, r, cam);
  const warm = new THREE.Color(0xffc27a), base = new THREE.Color(0xfff3dc);
  const stop = runWhenVisible(el, (dt, t) => {
    orbit.step(dt);
    if (!orbit.s.dragging && !reducedMotion) orbit.s.ty += dt * 0.12;
    cake.rotation.y = orbit.s.yaw;
    const d = cam.aspect < 0.9 ? 8.8 : 7.2;
    cam.position.set(0, 1.4 + orbit.s.pitch * 6, d);
    cam.lookAt(0, 1.15, 0);
    const w = wishT < 0 ? 0 : Math.min(1, wishT * 2) * Math.max(0, 1 - Math.max(0, wishT - 3.5) / 1.5);
    flames.forEach((f) => {
      const fl = reducedMotion ? 1 : 1 + Math.sin(t * 13 + f.ph) * 0.08 + Math.sin(t * 7.3 + f.ph) * 0.06;
      f.s.scale.set(0.15 * (1 + w * 0.6) * fl, 0.24 * (1 + w * 0.9) * fl, 1);
      f.core.scale.set(1, 2 * fl * (1 + w * 0.5), 1);
    });
    glow.intensity = 1.2 + w * 3.5 + (reducedMotion ? 0 : Math.sin(t * 9) * 0.08);
    hemi.color.copy(base).lerp(warm, w);
    r.toneMappingExposure = 1.05 + w * 0.15;
    if (wishT >= 0) {
      wishT += dt;
      (sparkles.material as THREE.PointsMaterial).opacity = w * 0.9;
      for (let i = 0; i < NS; i++) {
        sp[i * 3] += sv[i * 3] * dt; sp[i * 3 + 1] += sv[i * 3 + 1] * dt; sp[i * 3 + 2] += sv[i * 3 + 2] * dt;
      }
      sg.attributes.position.needsUpdate = true;
      if (wishT > 5) wishT = -1;
    }
    r.render(scene, cam);
  });
  return () => { stop(); stopResize(); r.dispose(); r.forceContextLoss(); el.querySelector("canvas")?.remove(); };
}
