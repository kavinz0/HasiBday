import * as THREE from "three";

/** A small, realistic seven-spot ladybug. Head points along +z, body sits on y = 0. */
export function buildLadybug(shadows = false) {
  const red = new THREE.MeshPhysicalMaterial({ color: 0xa82320, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 });
  const blk = new THREE.MeshPhysicalMaterial({ color: 0x121010, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const wht = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.5 });
  const bug = new THREE.Group();
  const S = new THREE.Vector3(0.5, 0.36, 0.62);
  const pivs: [THREE.Group, number][] = [], hind: [THREE.Group, number][] = [], legs: [THREE.Group, number, number][] = [];
  const under = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), blk);
  under.scale.set(S.x * 0.9, S.y * 0.55, S.z * 0.92);
  under.position.y = 0.02;
  bug.add(under);
  const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const mm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, d.length(), 6), blk);
    mm.position.copy(a).addScaledVector(d, 0.5);
    mm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return mm;
  };
  const SP: [number, number, number][] = [[0.03, 0.55, 0.16], [0.5, 0.3, 0.14], [0.6, -0.2, 0.13], [0.32, -0.55, 0.12]];
  for (const sd of [1, -1]) {
    const piv = new THREE.Group();
    piv.position.set(0, S.y * 0.96, 0);
    bug.add(piv);
    pivs.push([piv, sd]);
    const el = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, sd > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2), red);
    el.scale.copy(S);
    el.position.y = -S.y * 0.96;
    el.castShadow = shadows;
    piv.add(el);
    for (const [x, z, r] of SP) {
      const y = Math.sqrt(1 - x * x - z * z);
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8), blk);
      s.position.set(sd * x * 0.94, y * 0.94, z * 0.94);
      el.add(s);
    }
    const hg = new THREE.CircleGeometry(1, 28);
    hg.rotateX(-Math.PI / 2);
    hg.scale(0.32, 1, 0.85);
    hg.translate(0, 0, -0.8);
    const hw = new THREE.Mesh(hg, new THREE.MeshPhysicalMaterial({ color: 0xefe4d6, transparent: true, opacity: 0.42, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    const hgp = new THREE.Group();
    hgp.position.set(sd * 0.12, S.y * 0.82, 0.18);
    hgp.add(hw);
    hgp.visible = false;
    bug.add(hgp);
    hind.push([hgp, sd]);
    for (const [z0, dz] of [[0.26, 0.14], [0, 0], [-0.26, -0.16]]) {
      const g = new THREE.Group();
      g.position.set(sd * 0.26, -0.04, z0);
      const k1 = new THREE.Vector3(sd * 0.2, -0.06, dz * 0.6), k2 = new THREE.Vector3(sd * 0.34, -0.21, dz);
      g.add(seg(new THREE.Vector3(), k1, 0.028));
      g.add(seg(k1, k2, 0.022));
      bug.add(g);
      legs.push([g, sd, z0 * 9]);
    }
    bug.add(seg(new THREE.Vector3(sd * 0.05, 0.03, S.z + 0.12), new THREE.Vector3(sd * 0.17, 0.11, S.z + 0.3), 0.012));
    const wm = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), wht);
    wm.scale.set(0.085, 0.05, 0.07);
    wm.position.set(sd * 0.27, 0.165, S.z * 0.8);
    bug.add(wm);
  }
  const pro = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), blk);
  pro.scale.set(0.44, 0.26, 0.26);
  pro.position.z = S.z * 0.72;
  pro.castShadow = shadows;
  bug.add(pro);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), blk);
  head.scale.set(1, 0.7, 0.75);
  head.position.set(0, 0.01, S.z * 0.72 + 0.28);
  bug.add(head);

  /** open: wing cases 0..1; hw: hind wings 0..1; flap adds flutter. */
  const setWings = (open: number, hw: number, t = 0, flap = 0) => {
    for (const [p, sd] of pivs) { p.rotation.z = sd * open * 1.05; p.rotation.x = -open * 0.35; }
    for (const [g, sd] of hind) {
      g.visible = hw > 0.01;
      g.scale.setScalar(Math.max(0.001, hw));
      g.rotation.set(0, sd * 0.75, sd * (0.2 + Math.sin(t * 55) * 0.35 * flap));
    }
  };
  const walk = (t: number, amount: number) => {
    for (const [g, sd, ph] of legs) g.rotation.y = Math.sin(t * 14 + ph + (sd > 0 ? 0 : Math.PI)) * 0.35 * amount;
  };
  return { bug, setWings, walk };
}

/** Renders the 3D ladybug to two small images (wings closed and open) for the 2D page companion. */
export function ladybugSprites(env: (r: THREE.WebGLRenderer) => THREE.Texture): { closed: string; open: string } | null {
  try {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.setSize(192, 192);
    r.setPixelRatio(1);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.setClearColor(0, 0);
    const s = new THREE.Scene();
    s.environment = env(r);
    const l = new THREE.DirectionalLight(0xfff0d8, 2.2);
    l.position.set(-3, 8, 2);
    s.add(l, new THREE.HemisphereLight(0xfffaf0, 0xcbbfa9, 0.6));
    const cam = new THREE.OrthographicCamera(-0.92, 0.92, 0.92, -0.92, 0.1, 30);
    cam.position.set(0, 8, -1.6);
    cam.lookAt(0, 0, 0.05);
    const lb = buildLadybug();
    s.add(lb.bug);
    lb.setWings(0, 0);
    r.render(s, cam);
    const closed = r.domElement.toDataURL();
    lb.setWings(1, 1);
    r.render(s, cam);
    const open = r.domElement.toDataURL();
    r.dispose();
    r.forceContextLoss();
    return { closed, open };
  } catch {
    return null;
  }
}
