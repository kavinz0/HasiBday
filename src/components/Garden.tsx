import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { birthdayConfig as C } from "../config";
import { Q, reducedMotion } from "../lib/quality";
import { makeRenderer, warmEnvironment, goldenLights, makeDust, runWhenVisible, onResize, webglAvailable, dragOrbit } from "../three/common";
import { buildSunflower, type Sunflower } from "../three/sunflower";
import { buildLadybug } from "../three/ladybug";
import { Bug } from "./Bits";

export default function Garden() {
  const host = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const back = useRef<() => void>(() => {});
  const [noGL] = useState(() => !webglAvailable());

  useEffect(() => {
    if (noGL) return;
    const el = host.current!;
    let built = false, cleanup = () => {};
    /* build lazily, the first time the garden comes near the screen */
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || built) return;
      built = true;
      cleanup = build(el, setMsg, back);
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => { io.disconnect(); cleanup(); };
  }, [noGL]);

  return (
    <section id="garden" className="band garden">
      <div className="wrap">
        <header className="sec-head">
          <Bug className="head-bug" />
          <h2>The sunflower garden</h2>
          <p>Drag to wander through the garden. Tap a sunflower to bring it into focus.</p>
        </header>
      </div>
      <div className="garden-stage" ref={host} data-perch="tr">
        {noGL && <p className="nogl">This garden needs 3D graphics, which this browser has turned off.</p>}
        {msg && (
          <div className="garden-note" role="status">
            <p>{msg}</p>
            <button className="btn ghost" onClick={() => back.current()}>Back to the garden</button>
          </div>
        )}
        {!msg && !noGL && <span className="garden-hint" aria-hidden="true">Drag to explore</span>}
      </div>
    </section>
  );
}

function build(el: HTMLElement, setMsg: (m: string | null) => void, back: React.MutableRefObject<() => void>) {
  const r = makeRenderer(el, { shadows: true });
  const scene = new THREE.Scene();
  scene.environment = warmEnvironment(r);
  scene.fog = new THREE.Fog(0xf1dfb2, 9, 26);
  const { sun } = goldenLights(scene, true);
  sun.position.set(-6, 9, 5);

  /* ground, grass and little white flowers */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x7c8a4a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const blade = new THREE.ConeGeometry(0.035, 0.5, 3);
  blade.translate(0, 0.25, 0);
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0x6f8a3a, roughness: 0.9 }), Q.grass);
  const o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < Q.grass; i++) {
    const a = Math.random() * Math.PI * 2, d = 1 + Math.sqrt(Math.random()) * 11;
    o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 2);
    o.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 3, (Math.random() - 0.5) * 0.5);
    o.scale.setScalar(0.6 + Math.random() * 0.9);
    o.updateMatrix();
    grass.setMatrixAt(i, o.matrix);
    grass.setColorAt(i, col.setHSL(0.2 + Math.random() * 0.05, 0.45, 0.32 + Math.random() * 0.12));
  }
  scene.add(grass);
  const daisyG = new THREE.CircleGeometry(0.09, 8);
  daisyG.rotateX(-Math.PI / 2);
  const daisies = new THREE.InstancedMesh(daisyG, new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0x2a2418, roughness: 0.6 }), 70);
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * 8;
    o.position.set(Math.cos(a) * d, 0.18 + Math.random() * 0.15, Math.sin(a) * d - 1);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(0.7 + Math.random() * 0.6);
    o.updateMatrix();
    daisies.setMatrixAt(i, o.matrix);
  }
  scene.add(daisies);

  /* sunflowers at different depths, all leaning toward the visitor */
  const spots: [number, number, number][] = [[0, 0, 1], [-2.6, -2.2, 1.15], [2.8, -1.6, 1.1], [-5, -5.5, 1.3], [5.2, -6, 1.35], [-1.2, -8, 1.4], [1.8, -4.4, 1.2]];
  const flowers: { f: Sunflower; pos: THREE.Vector3; ph: number }[] = [];
  spots.slice(0, Q.garden).forEach(([x, z, s], i) => {
    const f = buildSunflower({ florets: Math.round(Q.florets * (i === 0 ? 0.8 : 0.45)), stemLength: 3.4 * s, leaves: 2, shadows: i < 3 });
    f.group.scale.setScalar(0.55 * s);
    f.group.position.set(x, 3.4 * s * 0.55, z);
    f.group.rotation.y = Math.atan2(-x, 9 - z) * 0.8 + (Math.random() - 0.5) * 0.3;
    f.group.rotation.x = 0.12;
    scene.add(f.group);
    flowers.push({ f, pos: f.head.getWorldPosition(new THREE.Vector3()), ph: Math.random() * 6 });
  });
  scene.updateMatrixWorld();
  flowers.forEach((fl) => fl.f.head.getWorldPosition(fl.pos));

  /* a few ladybugs resting on petals */
  const bugs = flowers.slice(0, 3).map((fl, i) => {
    const lb = buildLadybug();
    const h = new THREE.Group();
    lb.bug.rotation.x = Math.PI / 2;
    lb.bug.scale.setScalar(0.27);
    h.add(lb.bug);
    const ang = [-0.6, 2.4, 0.9][i];
    h.position.copy(fl.f.petalPoint(ang, 0.55)).add(new THREE.Vector3(0, 0, 0.06));
    h.rotation.z = ang + Math.PI + Math.PI / 2;
    fl.f.head.add(h);
    return lb;
  });

  const pollen = makeDust(Q.dust, [20, 6, 16], 0xffd56a, 0.06);
  pollen.points.position.set(0, 3, -3);
  scene.add(pollen.points);

  const cam = new THREE.PerspectiveCamera(38, el.clientWidth / el.clientHeight, 0.1, 80);
  const orbitC = new THREE.Vector3(0, 1.6, -2.5);
  const view = { focus: null as null | number, k: 0, target: new THREE.Vector3().copy(orbitC) };
  const raycastPick = (e: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    let best = -1, bd = 1e9;
    flowers.forEach((fl, i) => {
      const v = fl.pos.clone().project(cam);
      const sx = (v.x * 0.5 + 0.5) * rect.width, sy = (-v.y * 0.5 + 0.5) * rect.height;
      const d = Math.hypot(px - sx, py - sy);
      const rad = (1.3 / fl.pos.distanceTo(cam.position)) * rect.height;
      if (d < Math.max(40, rad) && d < bd) { bd = d; best = i; }
    });
    if (best >= 0) {
      view.focus = best;
      setMsg(C.gardenMessages[best % C.gardenMessages.length]);
    }
  };
  const orbit = dragOrbit(el, { yaw: 0, pitch: 0.18, minPitch: 0.02, maxPitch: 0.5, onTap: raycastPick });
  back.current = () => { view.focus = null; setMsg(null); };

  const stopResize = onResize(el, r, cam);
  const camPos = new THREE.Vector3(), tmp = new THREE.Vector3();
  let idle = 0;
  const stop = runWhenVisible(el, (dt, t) => {
    orbit.step(dt);
    if (orbit.s.dragging) idle = 0; else idle += dt;
    if (!reducedMotion && idle > 4 && view.focus === null) orbit.s.ty += dt * 0.05; // slow drift between flowers
    const radius = cam.aspect < 0.8 ? 13 : 10.5;
    camPos.set(Math.sin(orbit.s.yaw) * radius, 1.2 + orbit.s.pitch * 8, Math.cos(orbit.s.yaw) * radius).add(new THREE.Vector3(orbitC.x, 0, orbitC.z));
    view.k += ((view.focus !== null ? 1 : 0) - view.k) * (1 - Math.pow(0.02, dt));
    if (view.focus !== null) {
      const fp = flowers[view.focus].pos;
      tmp.copy(fp).add(new THREE.Vector3(0, 0.15, 2.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), flowers[view.focus].f.group.rotation.y));
      view.target.lerp(fp, 1 - Math.pow(0.02, dt));
      cam.position.lerpVectors(camPos, tmp, view.k);
    } else {
      view.target.lerp(orbitC, 1 - Math.pow(0.05, dt));
      cam.position.copy(camPos);
    }
    cam.lookAt(view.target);
    flowers.forEach((fl) => fl.f.sway(t + fl.ph, reducedMotion ? 0 : 0.8));
    bugs.forEach((b, i) => b.walk(t + i, 0));
    pollen.update(dt, t, 0.8);
    r.render(scene, cam);
  });
  return () => { stop(); stopResize(); r.dispose(); r.forceContextLoss(); el.querySelector("canvas")?.remove(); };
}
