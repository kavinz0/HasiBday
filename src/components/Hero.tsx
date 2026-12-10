import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { birthdayConfig as C } from "../config";
import { Q, reducedMotion, store } from "../lib/quality";
import { makeRenderer, warmEnvironment, goldenLights, makeDust, runWhenVisible, onResize, webglAvailable } from "../three/common";
import { buildSunflower, loosePetal } from "../three/sunflower";
import { buildLadybug, ladybugSprites } from "../three/ladybug";
import { setSprites } from "./Companion";
import { Bug, SunflowerMark } from "./Bits";

type Phase = "intro" | "playing" | "done";

export default function Hero({ skipIntro }: { skipIntro: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ play: () => void; finish: () => void } | null>(null);
  const [phase, setPhase] = useState<Phase>(skipIntro ? "done" : "intro");
  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("locked", phase !== "done");
    if (phase === "done") store.set("ss-seen", 1);
  }, [phase]);

  useEffect(() => {
    const el = host.current!;
    if (!webglAvailable()) { setNoGL(true); setReady(true); return; }
    const r = makeRenderer(el, { shadows: true });
    const scene = new THREE.Scene();
    scene.environment = warmEnvironment(r);
    goldenLights(scene, true);
    const sprites = ladybugSprites((rr) => warmEnvironment(rr));
    if (sprites) setSprites(sprites);

    const flower = buildSunflower({ florets: Q.florets, shadows: true, leaves: 2 });
    const stage = new THREE.Group();
    stage.add(flower.group);
    scene.add(stage);
    flower.group.rotation.set(0.12, -0.32, 0.04);

    /* ladybug resting on a petal */
    const lb = buildLadybug(true);
    const holder = new THREE.Group();
    lb.bug.rotation.x = Math.PI / 2;
    lb.bug.scale.setScalar(0.27);
    holder.add(lb.bug);
    flower.head.add(holder);
    const petalAngle = -0.55; // lower-right petal, clear of the headline
    const crawl = { along: 0.72, target: 0.72, pause: 1, heading: petalAngle + Math.PI, active: !reducedMotion, moving: 0 };
    const placeBug = (dt: number, t: number) => {
      if (crawl.active) {
        if (crawl.pause > 0) { crawl.pause -= dt; crawl.moving = Math.max(0, crawl.moving - dt * 4); }
        else {
          const d = crawl.target - crawl.along;
          if (Math.abs(d) < 0.01) { crawl.pause = 1.5 + Math.random() * 2.5; crawl.target = 0.25 + Math.random() * 0.55; }
          else { crawl.along += Math.sign(d) * dt * 0.07; crawl.moving = Math.min(1, crawl.moving + dt * 4); }
          const want = petalAngle + (d < 0 ? Math.PI : 0);
          crawl.heading += Math.atan2(Math.sin(want - crawl.heading), Math.cos(want - crawl.heading)) * Math.min(1, dt * 3);
        }
      }
      holder.position.copy(flower.petalPoint(petalAngle, crawl.along)).add(new THREE.Vector3(0, 0, 0.055));
      holder.rotation.z = crawl.heading + Math.PI / 2;
      lb.walk(t, crawl.moving);
    };

    const dust = makeDust(Q.dust, [14, 9, 8], 0xffd27a, 0.07);
    scene.add(dust.points);

    const drifting: { m: THREE.Mesh; v: THREE.Vector3; s: THREE.Vector3 }[] = [];
    const spawnPetals = () => {
      for (let i = 0; i < 7; i++) {
        const m = loosePetal();
        m.position.set(-3 + Math.random() * 2, 2.5 + Math.random() * 2, 1 + Math.random() * 2);
        m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        scene.add(m);
        drifting.push({ m, v: new THREE.Vector3(0.6 + Math.random() * 0.5, -0.35 - Math.random() * 0.3, -0.1), s: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.5) });
      }
    };

    const cam = new THREE.PerspectiveCamera(32, el.clientWidth / el.clientHeight, 0.05, 80);
    const look = new THREE.Vector3();
    /* final framing: flower to the right on wide screens, above the text on tall ones */
    const finalShot = () => {
      const a = cam.aspect;
      if (a >= 1) { stage.position.set(2.3, -0.15, 0); return { pos: new THREE.Vector3(0.4, 0.6, 10.5), look: new THREE.Vector3(0.6, -0.1, 0) }; }
      stage.position.set(0, 1.55, 0);
      return { pos: new THREE.Vector3(0, 0.4, 9 + (1 - a) * 6), look: new THREE.Vector3(0, -0.6, 0) };
    };
    const macroShot = () => {
      const f = finalShot();
      const c = flower.head.getWorldPosition(new THREE.Vector3());
      return { pos: c.clone().add(new THREE.Vector3(0.35, 0.25, 2.2)), look: c.clone().add(new THREE.Vector3(0.15, -0.1, 0)), f };
    };
    const shot = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 };
    const setShot = (p: THREE.Vector3, l: THREE.Vector3) => Object.assign(shot, { px: p.x, py: p.y, pz: p.z, lx: l.x, ly: l.y, lz: l.z });
    let current: "macro" | "final" = skipIntro ? "final" : "macro";
    const frameShot = () => {
      const m = macroShot();
      if (current === "final") setShot(m.f.pos, m.f.look); else setShot(m.pos, m.look);
    };
    frameShot();
    const stopResize = onResize(el, r, cam, () => { if (!tl?.isActive()) frameShot(); });

    let breeze = 1, dustSpeed = 1;
    let tl: gsap.core.Timeline | null = null;
    const finish = () => {
      tl?.kill();
      current = "final";
      frameShot();
      breeze = 1; dustSpeed = 1;
      setPhase("done");
    };
    const play = () => {
      if (reducedMotion) { finish(); return; }
      setPhase("playing");
      const m = macroShot();
      tl = gsap.timeline({ onComplete: finish });
      const closer = m.pos.clone().lerp(m.look, 0.35);
      tl.to(shot, { px: closer.x, py: closer.y, pz: closer.z, duration: 1.6, ease: "power2.inOut" })
        .add(() => { crawl.pause = 0; crawl.target = 0.3; breeze = 2.2; spawnPetals(); dustSpeed = 2.5; }, 0.3)
        .to(shot, { px: m.f.pos.x, py: m.f.pos.y, pz: m.f.pos.z, lx: m.f.look.x, ly: m.f.look.y, lz: m.f.look.z, duration: 2.6, ease: "power3.inOut" }, 1.7);
    };
    api.current = { play, finish };

    let first = true;
    const stop = runWhenVisible(el, (dt, t) => {
      flower.sway(t, reducedMotion ? 0 : breeze);
      placeBug(dt, t);
      dust.update(dt, t, dustSpeed);
      for (const d of drifting) {
        d.m.position.addScaledVector(d.v, dt);
        d.m.rotation.x += d.s.x * dt; d.m.rotation.y += d.s.y * dt; d.m.rotation.z += d.s.z * dt;
      }
      cam.position.set(shot.px, shot.py, shot.pz);
      look.set(shot.lx, shot.ly, shot.lz);
      cam.lookAt(look);
      r.render(scene, cam);
      if (first) { first = false; setReady(true); }
    });
    return () => { stop(); stopResize(); tl?.kill(); r.dispose(); r.forceContextLoss(); el.innerHTML = ""; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = () => (noGL ? setPhase("done") : api.current?.play());
  const skip = () => (noGL ? setPhase("done") : api.current?.finish());

  return (
    <section id="top" className={`hero is-${phase}`} aria-label="Welcome">
      <div className="bokeh" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <div className="hero-canvas" ref={host} aria-hidden="true">
        {noGL && <SunflowerMark className="hero-fallback" petals={34} />}
      </div>
      <div className="sunwash" aria-hidden="true" />

      <div className="intro" hidden={phase === "done"}>
        <h1 className="intro-title">Something beautiful is blooming…</h1>
        <p className="intro-sub">A little celebration is waiting for you.</p>
        <button className="btn gold" onClick={enter} disabled={!ready || phase === "playing"}>
          {ready ? "Enter Hasini's world" : "Planting the sunflower…"}
        </button>
      </div>
      {phase !== "done" && <button className="skip" onClick={skip} disabled={!ready}>Skip intro</button>}

      <div className="hero-copy" hidden={phase !== "done"}>
        <p className="hand">A 13th birthday sleepover</p>
        <h1>{C.headline}</h1>
        <p className="lede">Let's make this a night to remember.</p>
        <p className="editorial">{C.editorial}</p>
        <a className="btn" href="#journal">Explore the celebration</a>
        <a className="scroll-cue" href="#journal" aria-label="Scroll to the memories">
          <span>Scroll</span><i />
        </a>
        <Bug className="float-bug a" /><Bug className="float-bug b" />
      </div>
    </section>
  );
}
