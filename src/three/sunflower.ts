import * as THREE from "three";

/*
 * Procedural sunflower modelled on the supplied reference photo:
 * - about 34 long, lance-shaped lemon-gold ray petals in two overlapping rows, creased down the middle,
 *   deeper gold at the base and lighter toward the tips;
 * - a seed disk roughly half the head's width with three bands: an outer ring of orange-ochre florets with
 *   tiny yellow tips and dark anther dashes, a dark brown band, and an olive-yellow spiral centre;
 * - green pointed bracts behind the head, a thick tapering stem, and broad veined leaves.
 * Repeated parts are instanced, so one flower is a handful of draw calls.
 */

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Petal colour: deeper gold at the base, bright lemon body, soft streaks along the length. */
function petalTexture() {
  return canvasTex(128, 256, (x) => {
    const g = x.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, "#c57a00");
    g.addColorStop(0.18, "#e6a400");
    g.addColorStop(0.55, "#f4be00");
    g.addColorStop(1, "#ffd21f");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 26; i++) {
      const px = 8 + (i / 26) * 112 + rand(-2, 2);
      x.strokeStyle = i % 3 ? "rgba(255,240,150,.18)" : "rgba(190,120,0,.16)";
      x.lineWidth = rand(0.8, 2.2);
      x.beginPath();
      x.moveTo(64 + (px - 64) * 0.35, 256);
      x.quadraticCurveTo(px, 140, 64 + (px - 64) * 0.6, 0);
      x.stroke();
    }
    x.strokeStyle = "rgba(170,105,0,.28)";
    x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(64, 256); x.lineTo(64, 20); x.stroke();
  });
}

function leafTexture() {
  return canvasTex(256, 256, (x) => {
    const g = x.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, "#4c6a2a");
    g.addColorStop(1, "#6f8f38");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "rgba(200,220,140,.55)";
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(128, 256); x.lineTo(128, 6); x.stroke();
    x.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      const y = 236 - i * 25;
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(128, y);
        x.quadraticCurveTo(128 + s * 50, y - 14, 128 + s * 120, y - 46);
        x.stroke();
      }
    }
  });
}

/**
 * A curved strip: u runs base to tip, v runs across. Pointed tip, narrow base,
 * cupped across the width, creased down the middle, bent along the length.
 */
function bladeGeometry(o: { len: number; width: number; bend: number; cup: number; crease: number; twist: number; serrate?: number; shape?: (u: number) => number }) {
  const nu = 18, nv = 7;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const shape = o.shape ?? ((u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.9));
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    let w = o.width * shape(u);
    if (o.serrate) w *= 1 + o.serrate * Math.sin(u * 70) * u;
    for (let j = 0; j <= nv; j++) {
      const v = (j / nv) * 2 - 1;
      const x = u * o.len;
      let y = (v * w) / 2;
      let z = o.bend * u * u * o.len + o.cup * v * v * w - o.crease * (1 - Math.abs(v)) * w * Math.sin(Math.PI * u);
      const a = o.twist * u;
      const y2 = y * Math.cos(a) - z * Math.sin(a), z2 = y * Math.sin(a) + z * Math.cos(a);
      y = y2; z = z2;
      pos.push(x, y, z);
      uv.push(j / nv, u);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* Shared resources so many flowers cost little. */
let shared: ReturnType<typeof makeShared> | null = null;
function makeShared() {
  const ptex = petalTexture();
  const petalMat = new THREE.MeshStandardMaterial({
    map: ptex, emissiveMap: ptex, emissive: new THREE.Color(0xffa000), emissiveIntensity: 0.07,
    roughness: 0.55, side: THREE.DoubleSide,
  });
  const petals = [
    bladeGeometry({ len: 1.32, width: 0.36, bend: -0.1, cup: 0.18, crease: 0.12, twist: 0.12 }),
    bladeGeometry({ len: 1.42, width: 0.33, bend: -0.2, cup: 0.22, crease: 0.1, twist: -0.18 }),
    bladeGeometry({ len: 1.25, width: 0.4, bend: 0.04, cup: 0.12, crease: 0.14, twist: 0.3 }),
  ];
  const bract = bladeGeometry({ len: 0.5, width: 0.2, bend: -0.3, cup: 0.12, crease: 0.05, twist: 0.1 });
  const bractMat = new THREE.MeshStandardMaterial({ color: 0x5c7a31, roughness: 0.7, side: THREE.DoubleSide });
  const leafTex = leafTexture();
  const leaf = bladeGeometry({
    len: 2.1, width: 1.35, bend: -0.22, cup: 0.12, crease: 0.08, twist: 0.15, serrate: 0.05,
    shape: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 0.8),
  });
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.6, side: THREE.DoubleSide });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5f7d34, roughness: 0.75 });
  const floret = new THREE.IcosahedronGeometry(1, 2);
  const tube = new THREE.CylinderGeometry(0.5, 0.62, 1, 9, 1);
  tube.translate(0, 0.5, 0);
  tube.rotateX(Math.PI / 2); // points along +z, out of the disk
  const floretMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.6, emissive: 0x6b4a00, emissiveIntensity: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x24160b, roughness: 0.6 });
  const diskMat = new THREE.MeshStandardMaterial({ color: 0x3a2410, roughness: 0.9 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x4f6b2b, roughness: 0.8 });
  return { petalMat, petals, bract, bractMat, leaf, leafMat, stemMat, floret, tube, floretMat, tipMat, darkMat, diskMat, backMat };
}

export type Sunflower = {
  group: THREE.Group;
  head: THREE.Group;
  /** Gentle breeze; call every frame. */
  sway: (t: number, strength?: number) => void;
  /** Local position on a petal's upper surface, for the ladybug. */
  petalPoint: (angle: number, along: number) => THREE.Vector3;
  diskRadius: number;
};

/** Builds a sunflower whose head faces +z. Disk radius is 1; petals reach about 2.3. */
export function buildSunflower(opts: { florets: number; stemLength?: number; leaves?: number; shadows?: boolean }): Sunflower {
  shared ??= makeShared();
  const S = shared;
  const group = new THREE.Group();
  const head = new THREE.Group();
  group.add(head);
  const m = new THREE.Object3D();
  const col = new THREE.Color();

  /* ray petals: two rows, three blade variants for an organic look */
  const rows = [
    { n: 34, r: 0.88, tilt: 0.1, z: 0.02, scale: 1 },
    { n: 21, r: 0.8, tilt: 0.24, z: -0.06, scale: 1.08 },
  ];
  type Inst = { mesh: THREE.InstancedMesh; base: THREE.Matrix4[]; phase: number[] };
  const insts: Inst[] = S.petals.map((g) => {
    const mesh = new THREE.InstancedMesh(g, S.petalMat, 40);
    mesh.count = 0;
    mesh.castShadow = !!opts.shadows;
    mesh.receiveShadow = !!opts.shadows;
    head.add(mesh);
    return { mesh, base: [], phase: [] };
  });
  const petalAngles: number[] = [];
  rows.forEach((row, ri) => {
    for (let i = 0; i < row.n; i++) {
      const a = (i / row.n) * Math.PI * 2 + (ri ? Math.PI / row.n : 0) + rand(-0.04, 0.04);
      if (ri === 0) petalAngles.push(a);
      const inst = insts[(i + ri) % 3];
      m.position.set(Math.cos(a) * row.r, Math.sin(a) * row.r, row.z + rand(-0.02, 0.02));
      m.rotation.set(0, 0, 0);
      m.rotateZ(a);
      m.rotateX(rand(-0.18, 0.18)); // roll
      m.rotateY(row.tilt + rand(-0.06, 0.1)); // lean back from the face
      const s = row.scale * rand(0.86, 1.12);
      m.scale.set(s, rand(0.88, 1.1), 1);
      m.updateMatrix();
      const k = inst.mesh.count++;
      inst.mesh.setMatrixAt(k, m.matrix);
      inst.base.push(m.matrix.clone());
      inst.phase.push(Math.random() * 6.28);
      inst.mesh.setColorAt(k, col.setHSL(0.13 + rand(-0.012, 0.01), 1, rand(0.78, 0.92)));
    }
  });
  insts.forEach((i) => { i.mesh.instanceMatrix.needsUpdate = true; if (i.mesh.instanceColor) i.mesh.instanceColor.needsUpdate = true; });

  /* green bracts and receptacle behind the head */
  const bracts = new THREE.InstancedMesh(S.bract, S.bractMat, 30);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    m.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, -0.2);
    m.rotation.set(0, 0, 0);
    m.rotateZ(a);
    m.rotateY(0.9);
    m.scale.setScalar(rand(0.85, 1.15));
    m.updateMatrix();
    bracts.setMatrixAt(i, m.matrix);
  }
  head.add(bracts);
  const back = new THREE.Mesh(new THREE.SphereGeometry(1.02, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), S.backMat);
  back.rotation.x = Math.PI / 2;
  back.scale.set(1, 1, 0.42);
  back.position.z = -0.04;
  head.add(back);

  /* seed disk */
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), S.diskMat);
  disk.position.z = 0.03;
  disk.receiveShadow = !!opts.shadows;
  head.add(disk);
  const N = opts.florets;
  const fl = new THREE.InstancedMesh(S.floret, S.floretMat, N);
  const outerN = Math.floor(N * 0.45);
  const tubes = new THREE.InstancedMesh(S.tube, S.floretMat, outerN);
  const tips = new THREE.InstancedMesh(S.floret, S.tipMat, outerN);
  const anth = new THREE.InstancedMesh(S.tube, S.darkMat, Math.ceil(outerN / 3));
  let nt = 0, na = 0;
  const domeZ = (r: number) => 0.05 + 0.16 * (1 - r * r) - 0.05 * Math.exp(-((r - 0.45) ** 2) / 0.02);
  for (let i = 0; i < N; i++) {
    const r = 0.98 * Math.sqrt((i + 0.5) / N);
    const a = i * 2.39996323;
    const x = Math.cos(a) * r, y = Math.sin(a) * r, z = domeZ(r);
    const size = 0.022 + 0.017 * r;
    if (r < 0.36) col.set(0x8c8430).lerp(new THREE.Color(0xc2b24a), Math.max(0, 1 - r / 0.2) * 0.7);
    else if (r < 0.6) col.set(0x3d2412).offsetHSL(0, 0, rand(-0.03, 0.04));
    else col.set(0xb5641a).offsetHSL(rand(-0.01, 0.01), 0, rand(-0.06, 0.05));
    if (r < 0.62) {
      m.position.set(x, y, z);
      m.rotation.set(0, 0, a);
      m.scale.set(size * 1.25, size * 0.9, size * (r < 0.36 ? 0.8 : 1.1));
      m.updateMatrix();
      fl.setMatrixAt(i, m.matrix);
      fl.setColorAt(i, col);
    } else {
      /* outer band: little upright tubes with a yellow pistil tip */
      m.position.set(x, y, z - 0.01);
      m.rotation.set(rand(-0.15, 0.15), rand(-0.15, 0.15), 0);
      m.scale.set(size * 1.4, size * 1.4, 0.06 + rand(0, 0.03));
      m.updateMatrix();
      fl.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      fl.setColorAt(i, col);
      if (nt < outerN) {
        tubes.setMatrixAt(nt, m.matrix);
        tubes.setColorAt(nt, col);
        const tz = m.position.z + m.scale.z + 0.005;
        const tm = new THREE.Object3D();
        tm.position.set(x, y, tz);
        tm.scale.setScalar(size * 0.55);
        tm.updateMatrix();
        tips.setMatrixAt(nt, tm.matrix);
        if (r > 0.64 && r < 0.86 && nt % 3 === 0 && na < anth.count) {
          m.scale.set(size * 0.5, size * 0.5, 0.09 + rand(0, 0.03));
          m.updateMatrix();
          anth.setMatrixAt(na++, m.matrix);
        }
        nt++;
      }
    }
  }
  tubes.count = nt; tips.count = nt; anth.count = na;
  for (const im of [fl, tubes, tips, anth]) { im.castShadow = false; im.receiveShadow = !!opts.shadows; head.add(im); }

  /* stem: tapering tube curving down and back from the head */
  const L = opts.stemLength ?? 9;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.35), new THREE.Vector3(0, -0.6, -0.9),
    new THREE.Vector3(0.15, -2.4, -1.05), new THREE.Vector3(0.3, -L, -0.8),
  ]);
  const ts = 60, rs = 10;
  const stemG = new THREE.TubeGeometry(curve, ts, 0.16, rs, false);
  const p = stemG.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= ts; i++) {
    const c = curve.getPointAt(i / ts);
    const k = 0.72 + 0.5 * (i / ts); // thinner near the head
    for (let j = 0; j <= rs; j++) {
      const vi = i * (rs + 1) + j;
      p.setXYZ(vi, c.x + (p.getX(vi) - c.x) * k, c.y + (p.getY(vi) - c.y) * k, c.z + (p.getZ(vi) - c.z) * k);
    }
  }
  stemG.computeVertexNormals();
  const stem = new THREE.Mesh(stemG, S.stemMat);
  stem.castShadow = !!opts.shadows;
  group.add(stem);

  /* leaves on short petioles */
  const nLeaves = opts.leaves ?? 2;
  for (let i = 0; i < nLeaves; i++) {
    const t = 0.38 + i * 0.22;
    const at = curve.getPointAt(Math.min(0.95, t));
    const side = i % 2 ? -1 : 1;
    const leaf = new THREE.Mesh(S.leaf, S.leafMat);
    leaf.position.copy(at);
    leaf.rotation.set(-0.35, side > 0 ? 0.25 : Math.PI - 0.25, side * -0.55);
    leaf.scale.setScalar(rand(0.85, 1.05));
    leaf.castShadow = !!opts.shadows;
    group.add(leaf);
  }

  const tmp = new THREE.Matrix4(), rot = new THREE.Matrix4();
  const sway = (t: number, strength = 1) => {
    head.rotation.x = Math.sin(t * 0.7) * 0.035 * strength;
    head.rotation.y = Math.sin(t * 0.53 + 1) * 0.05 * strength;
    head.rotation.z = Math.sin(t * 0.31) * 0.02 * strength;
    for (const inst of insts) {
      for (let k = 0; k < inst.base.length; k++) {
        rot.makeRotationY(Math.sin(t * 1.7 + inst.phase[k]) * 0.035 * strength);
        tmp.multiplyMatrices(inst.base[k], rot);
        inst.mesh.setMatrixAt(k, tmp);
      }
      inst.mesh.instanceMatrix.needsUpdate = true;
    }
  };

  /** Surface point along a front-row petal; along 0..1 from base to tip. */
  const petalPoint = (angle: number, along: number) => {
    const r = 0.92 + along * 1.15;
    return new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0.1 - along * 0.18 + 0.05 * Math.sin(Math.PI * along));
  };

  return { group, head, sway, petalPoint, diskRadius: 1 };
}

/** A single loose petal for drifting effects. */
export function loosePetal() {
  shared ??= makeShared();
  const mesh = new THREE.Mesh(shared.petals[1], shared.petalMat);
  mesh.scale.setScalar(0.5);
  return mesh;
}
