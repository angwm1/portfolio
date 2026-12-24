// The journey: a train that runs through eight stations as you scroll.
import { AmbientLight, CatmullRomCurve3, Color, DirectionalLight, Fog, Group, PerspectiveCamera, Scene, TorusGeometry, Vector3 } from 'three';
import { Kit, clamp, glow, ink, random, rest, smooth, stage } from './kit.js';

const GAP = 36;
const DECK = 4;
const STOPS = 8;
const cream = '#f7efd6';
const red = '#e4573d';
const jungle = '#0b312e';
const lamp = '#ffd772';

// One landmark per station, drawn around its own origin and facing the track (+x)
const landmarks = [
  // Associates Consulting: shophouses, and the paper files Project INC replaced
  (k) => {
    ['#e98e7b', '#facb74', '#7cc6b8', '#f7efd6'].forEach((c, i) => {
      const z = (i - 1.5) * 4.2;
      k.box(5, 6.5 + (i % 2), 4, c, 0, 0, z).box(5.6, 0.5, 4.2, '#a8321c', 0, 6.5 + (i % 2), z).box(1.6, 0.3, 4.1, '#a8321c', 3, 2.8, z);
      for (const d of [-1.1, 0, 1.1]) k.box(0.2, 2, 0.7, '#1f4a5c', 2.5, 3.8, z + d);
      k.box(0.2, 2.2, 2.6, jungle, 2.5, 0, z);
    });
    for (let s = 0; s < 3; s++) for (let y = 0; y < 5 + s * 3; y++) k.box(1.7, 0.3, 1.25, y % 3 ? cream : lamp, 6.5, y * 0.32, -3.4 + s * 2.6, { ry: Math.sin(y * 9 + s) * 0.22 });
  },
  // CSIT: a guarded tower with a cloud over it
  (k, l) => {
    k.box(6, 13, 6, '#2b5d8c').box(6.6, 0.8, 6.6, '#152f4a', 0, 13);
    for (let y = 1.5; y < 12; y += 1.6) for (let z = -2; z <= 2; z += 1.3) (Math.sin(y * 7 + z * 3) > -0.2 ? l : k).box(0.15, 0.8, 0.8, Math.sin(y * 7 + z * 3) > -0.2 ? lamp : '#152f4a', 3.05, y, z);
    for (const [x, y, z, r] of [[0, 17.5, 0, 2.4], [0.6, 17, 2.8, 1.8], [0.4, 17, -2.9, 1.9], [0, 18.8, 1, 1.8]]) k.ball(r, '#ffffff', x, y, z, { sy: 0.8 });
    k.box(0.5, 2, 2.2, red, 3.3, 9.6).add(new TorusGeometry(0.75, 0.2, 5, 14), red, 3.3, 11.6, 0, { ry: Math.PI / 2 });
  },
  // Kemp Studios: a park walk, with the app that counted the steps
  (k, l) => {
    k.box(0.9, 11, 5.6, jungle, 0, 0.4, 0, { rz: 0.06 });
    l.box(0.2, 9.6, 4.9, '#7cc6b8', 0.45, 1.1, 0, { rz: 0.06 });
    for (let i = 0; i < 7; i++) l.box(0.2, 0.55, 0.55, i > 4 ? red : cream, 0.75, 2.4 + i * 1.05, Math.sin(i * 1.1) * 1.4);
    for (let i = 0; i < 11; i++) k.tube(0.75, 0.75, 0.14, '#e6d4b2', 4 + Math.sin(i * 0.8) * 1.4, 0, -10 + i * 2, 8);
    for (const [x, z] of [[-3, 7], [-1, -7], [4, 9], [-4, -4]]) k.tree(x, 0, z, 1.7, '#2e7f68', '#58a67c');
  },
  // DoctorNowSG: a hospital
  (k, l) => {
    k.box(6, 9, 12, cream).box(6.4, 0.5, 12.4, '#7cc6b8', 0, 9).box(5, 4, 5, cream, 0, 9.5);
    for (let y = 1.2; y < 8; y += 1.9) for (let z = -5; z <= 5; z += 1.7) (Math.sin(y * 5 + z * 2) > 0 ? l : k).box(0.15, 1, 1, Math.sin(y * 5 + z * 2) > 0 ? lamp : '#3d8a84', 3.05, y, z);
    l.box(0.3, 2.8, 0.9, red, 2.65, 10.1).box(0.3, 0.9, 2.8, red, 2.65, 11.05);
    k.box(3, 1.6, 1.7, '#ffffff', 6.4, 0.4, 3, { ry: Math.PI / 2 }).box(1.72, 0.4, 3.02, red, 6.4, 1.1, 3);
  },
  // NTU: the Hive
  (k, l) => {
    [[0, 0, 0], [-2, 4.6, 1], [0.5, -4.8, 0.6], [2.6, 0.4, 0.3], [-4, 0, 0.7]].forEach(([x, z, o]) => {
      for (let f = 0; f < 6; f++) {
        const r = 1.6 + f * 0.24 + Math.sin(f + o * 4) * 0.15;
        k.tube(r + 0.25, r, 1.45, f % 2 ? '#d9c4a0' : '#e6d4b2', x + Math.sin(f * 1.3 + o) * 0.25, f * 1.75, z, 14);
        (f % 2 ? l : k).tube(r * 0.93, r * 0.93, 0.32, f % 2 ? lamp : '#2e7f68', x, f * 1.75 + 1.45, z, 14);
      }
      k.ball(1.7, '#2e7f68', x, 10.7, z, { sy: 0.4 });
    });
  },
  // Venturbuild: something being built
  (k, l) => {
    for (let f = 0; f < 5; f++) {
      k.box(6, 0.35, 7, '#c4aa85', 0, f * 2.2);
      if (f < 4) for (const x of [-2.6, 2.6]) for (const z of [-3, 0, 3]) k.box(0.35, 2.2, 0.35, '#e6d4b2', x, f * 2.2, z);
      if (f < 3) k.box(5.4, 1.9, 6.2, ['#3d8a84', '#58a67c', '#7cc6b8'][f], 0, f * 2.2 + 0.3);
    }
    k.box(0.7, 17, 0.7, '#f4b53f', -2, 0, -5.6).box(0.6, 0.6, 15, '#f4b53f', -2, 16, -1.4).rod([-2, 19, -5.6], [-2, 16.6, 4.5], 0.12, '#f4b53f').box(0.7, 2.6, 0.7, '#f4b53f', -2, 16.6, -5.6);
    k.box(0.08, 4.4, 0.08, jungle, -2, 11.6, 3.6);
    l.ball(1.25, lamp, -2, 10.7, 3.6);
    k.tube(0.6, 0.6, 0.8, '#7c8aba', -2, 11.6, 3.6, 8);
  },
  // Plant Origin: Bangkok
  (k, l) => {
    k.box(8, 0.8, 12, cream).box(5, 3.6, 8, '#fbe9b7', 0, 0.8);
    for (let i = 0; i < 4; i++) k.add(new Kit().cone(1, 1, '#fff', 0, 0, 0, 4).parts[0], i % 2 ? '#f4b53f' : '#d4513b', 0, 4.2 + i * 1.15, 0, { ry: Math.PI / 4, sx: 5 - i * 1.05, sy: 2.5, sz: 7.4 - i * 1.5 });
    k.tube(1.9, 2.3, 1.6, '#f4b53f', 1, 0, 9).add(new Kit().ball(1.8, '#fff').parts[0], '#f4b53f', 1, 2.2, 9).cone(0.8, 6.4, '#ffd772', 1, 3.2, 9, 9);
    for (let z = -3; z <= 3; z += 1.5) l.box(0.15, 1.8, 0.6, lamp, 2.55, 1.4, z);
    for (let i = 0; i < 9; i++) k.cone(0.55, 2, i % 2 ? '#58a67c' : '#2e7f68', 5.4, 0, -6 + i * 1.3, 5);
  },
  // Aastar Trading: the port
  (k, l) => {
    const rnd = random(21);
    const inks = [red, '#f4b53f', cream, '#58a67c', '#2b5d8c', '#e98e7b'];
    for (let z = -9; z < 10; z += 3.4) for (let x = -2; x < 4; x += 2.6) for (let y = 0, top = rnd(1, 4.6); y < top; y++) k.box(2.3, 1.7, 3.1, inks[Math.floor(rnd(0, 6))], x, y * 1.75, z);
    for (const z of [-6, 5]) {
      for (const x of [-5, -1]) for (const d of [-1.6, 1.6]) k.box(0.5, 14, 0.5, '#7cc6b8', x, 0, z + d);
      k.box(15, 0.7, 1, red, 0, 14, z).box(0.5, 5, 0.5, '#7cc6b8', -3, 14.7, z).rod([-3, 19.4, z], [7, 14.6, z], 0.16, '#7cc6b8');
      l.box(0.5, 0.5, 0.5, lamp, -3, 19.7, z);
    }
  },
];

// Eight stops from morning to night: [sky, light strength]
const skies = [['#9fd3c0', 1], ['#7cc6b8', 1], ['#7cc6b8', 1], ['#f3d9a0', 0.95], ['#f2ab7c', 0.88], ['#c9748a', 0.75], ['#6b4a8c', 0.6], ['#2a2a5e', 0.48]].map(([c, s]) => [new Color(c), s]);

export async function start(view, tell) {
  const scene = new Scene();
  scene.background = new Color(skies[0][0]);
  scene.fog = new Fog(skies[0][0], 48, 116);
  const camera = new PerspectiveCamera(34, 1, 1, 220);
  const ambient = new AmbientLight('#ffffff', 2);
  const light = new DirectionalLight('#fff0cf', 1.9);
  light.position.set(20, 26, 12);
  scene.add(ambient, light);

  const points = [];
  for (let i = -2; i <= STOPS + 1; i++) points.push(new Vector3(Math.sin(i * 0.95) * 9, DECK, -i * GAP));
  const curve = new CatmullRomCurve3(points);
  curve.arcLengthDivisions = 600;
  const total = curve.getLength();
  // Where each station falls along the curve
  const depths = [];
  for (let j = 0; j <= 1200; j++) {
    depths.push(curve.getPointAt(j / 1200).z);
    if (j % 100 === 0) await rest();
  }
  const stopAt = Array.from({ length: STOPS }, (_, i) => {
    let best = 0;
    let least = Infinity;
    for (let j = 0; j <= 1200; j++) {
      const d = Math.abs(depths[j] + i * GAP);
      if (d < least) [least, best] = [d, j / 1200];
    }
    return best;
  });
  const xAt = (z) => {
    let best = points[0];
    for (let j = 0; j <= 200; j++) {
      const p = samples[j];
      if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p;
    }
    return best.x;
  };
  const samples = curve.getSpacedPoints(200);

  // Viaduct
  const deck = new Kit();
  const spans = Math.round(total / 2.4);
  for (let i = 0; i < spans; i++) {
    await rest();
    const a = curve.getPointAt(i / spans);
    const b = curve.getPointAt((i + 1) / spans);
    const ry = Math.atan2(b.x - a.x, b.z - a.z);
    const m = a.clone().add(b).multiplyScalar(0.5);
    const length = a.distanceTo(b) + 0.25;
    deck.box(3.4, 0.6, length, '#e6d4b2', m.x, DECK - 0.95, m.z, { ry });
    for (const side of [-1.65, 1.65]) deck.box(0.2, 0.7, length, red, m.x + Math.cos(ry) * side, DECK - 0.75, m.z - Math.sin(ry) * side, { ry });
    if (i % 5 === 0) deck.tube(0.55, 0.7, DECK - 0.9, '#c4aa85', m.x, 0, m.z, 8).box(2.8, 0.5, 1, '#c4aa85', m.x, DECK - 1.4, m.z, { ry });
  }
  await rest();
  scene.add(deck.mesh());

  // Land, trees and distant flats
  const rnd = random(5);
  const land = new Kit().box(400, 1, 520, '#1b5f50', 0, -1, -GAP * 3.5);
  for (let i = 0; i < 260; i++) {
    await rest();
    // Merging everything at once would hold up the page
    if (i % 40 === 39) scene.add(land.mesh());
    const z = rnd(60, -GAP * 9.5);
    const x = xAt(z) + (rnd() > 0.24 ? -rnd(9, 60) : rnd(27, 50));
    const nearStop = Math.abs(z / GAP - Math.round(z / GAP)) < 0.33 && x > xAt(z) - 19 && x < xAt(z);
    if (!nearStop) land.tree(x, 0, z, rnd(1.1, 2.4), rnd() > 0.5 ? '#2e7f68' : '#12463f', '#58a67c');
  }
  for (let i = 0; i < 40; i++) land.ball(rnd(0.6, 1.1), '#2e7f68', xAt(-i * 8 + 20) + rnd(4, 9), 0.1, -i * 8 + 20, { sy: 0.7 });
  const lights = new Kit();
  for (let i = 0; i < 26; i++) {
    await rest();
    if (i % 7 === 6) scene.add(land.mesh());
    const z = 40 - i * 15;
    const h = rnd(8, 17);
    const x = xAt(z) - rnd(50, 78);
    land.box(5, h, 11, ['#f7efd6', '#e6d4b2', '#e98e7b', '#a7dccb'][i % 4], x, 0, z).box(5.3, 0.6, 11.3, red, x, h, z);
    for (let y = 1.4; y < h - 1; y += 1.9) for (let d = -4.4; d <= 4.4; d += 1.75) (rnd() > 0.55 ? lights : land).box(0.2, 0.9, 1, rnd() > 0.5 ? lamp : '#fbdd9c', x + 2.5, y, z + d);
  }
  await rest();
  scene.add(land.mesh());

  // Stations
  for (const [i, u] of stopAt.entries()) {
    await rest();
    const p = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    const ry = Math.atan2(-tangent.x, -tangent.z);
    const spot = new Group();
    const k = new Kit();
    const l = new Kit();
    landmarks[i](k, l);
    await rest();
    const things = [k.mesh(ink)];
    if (l.parts.length) things.push(l.mesh(glow));
    things.forEach((m) => { m.position.x = -13; });
    const s = new Kit().box(3.4, 0.5, 15, cream, -3.6, DECK - 0.6).box(3.2, DECK - 0.6, 1, '#c4aa85', -3.6, 0, -5).box(3.2, DECK - 0.6, 1, '#c4aa85', -3.6, 0, 5);
    for (const z of [-6, -2, 2, 6]) s.box(0.25, 3.3, 0.25, jungle, -4.6, DECK, z);
    s.box(4.2, 0.3, 14.5, red, -3.7, DECK + 3.3, 0, { rz: 0.1 });
    spot.add(...things, s.mesh());
    spot.position.set(p.x, 0, p.z);
    spot.rotation.y = ry;
    scene.add(spot);
  }
  await rest();
  scene.add(lights.mesh(glow));

  await rest();
  // Train: three cars, each following the curve on its own
  const cars = [0, 1, 2].map((i) => {
    const k = new Kit().box(2.3, 2.3, 6.6, cream, 0, 0.15).box(2.36, 0.5, 6.62, red, 0, 0.4).box(2.1, 0.25, 6.2, '#a7b7b0', 0, 2.45).box(1.9, 0.4, 5.6, jungle, 0, -0.2);
    for (const z of [-2.3, 0, 2.3]) k.box(2.38, 0.85, 1.35, '#1f4a5c', 0, 1.25, z);
    if (i === 0) k.box(1.9, 1, 0.1, '#1f4a5c', 0, 1.1, -3.32).box(2, 0.7, 0.5, red, 0, 0.2, -3.4);
    const mesh = k.mesh();
    const g = new Group();
    g.add(mesh);
    if (i === 0) g.add(new Kit().box(0.35, 0.25, 0.12, lamp, -0.7, 0.75, -3.62).box(0.35, 0.25, 0.12, lamp, 0.7, 0.75, -3.62).mesh(glow));
    scene.add(g);
    return g;
  });

  await rest();
  const clouds = Array.from({ length: 9 }, (_, i) => {
    const m = new Kit().ball(2.6, '#ffffff', 0, 0, 0, { sy: 0.4, sz: 1.7 }).ball(1.8, '#ffffff', 0.4, 0.8, 1.2, { sy: 0.5, sz: 1.4 }).mesh();
    m.position.set(-34 - (i % 3) * 8, 21 + (i % 4) * 2.4, 20 - i * 36);
    scene.add(m);
    return m;
  });

  let target = 0;
  let at = 0;
  let current = -1;
  let wide = true;
  let far = 1;
  const p = new Vector3();
  const dir = new Vector3();
  const look = new Vector3();
  // The train slows into every station, then pulls away
  const along = (v) => {
    const i = Math.min(STOPS - 2, Math.floor(v));
    return stopAt[i] + (stopAt[i + 1] - stopAt[i]) * smooth(clamp((v - i - 0.12) / 0.76));
  };

  const api = await stage(view, tell, {
    scene,
    camera,
    fit(w, h) {
      wide = w > 760;
      far = wide ? clamp(1.7 / (w / h), 1, 1.6) : 1.85;
      if (wide) camera.setViewOffset(w, h, -w * 0.19 * clamp((w / h - 0.7) / 0.8), 0, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.1, w, h);
    },
    frame(t, dt, moving) {
      at = moving ? at + (target - at) * (1 - Math.exp(-dt * 5)) : target;
      if (Math.abs(target - at) < 0.0005) at = target;
      const u = along(at);
      cars.forEach((car, i) => {
        const v = u + (3.5 - i * 7) / total;
        curve.getPointAt(clamp(v), p);
        curve.getTangentAt(clamp(v), dir);
        car.position.copy(p);
        car.position.y += 0.05 + Math.sin(t * 9 + i) * 0.012;
        car.rotation.y = Math.atan2(-dir.x, -dir.z);
      });
      curve.getPointAt(u, p);
      const swing = Math.sin(at * 1.3) * 0.22;
      camera.position.set(p.x + Math.cos(swing + 0.35) * 33 * far, p.y + 9 * far + Math.sin(at * 2) * 1.5, p.z + Math.sin(swing + 0.35) * 33 * far);
      camera.lookAt(look.set(p.x - 6, p.y + 3.4, p.z - 1));
      const i = Math.min(STOPS - 2, Math.floor(at));
      const mix = at - i;
      scene.background.lerpColors(skies[i][0], skies[i + 1][0], mix);
      scene.fog.color.copy(scene.background);
      const strength = skies[i][1] + (skies[i + 1][1] - skies[i][1]) * mix;
      ambient.intensity = 2 * strength;
      light.intensity = 1.9 * strength;
      clouds.forEach((c, n) => { c.position.x = -34 - (n % 3) * 8 + Math.sin(t * 0.08 + n) * 5; });
      const stop = Math.round(at);
      if (stop !== current) tell('stop', (current = stop));
    },
  });
  return {
    ...api,
    // 0 is the first station, 7 the last
    go(value) {
      target = clamp(value, 0, STOPS - 1);
      api.wake();
    },
  };
}
