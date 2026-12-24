// The hero: Marina Bay in 3D, standing between the name and the trees.
import {
  AmbientLight, CircleGeometry, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, TorusGeometry,
} from 'three';
import { Kit, clamp, random, rest, stage } from './kit.js';

const water = new ShaderMaterial({
  uniforms: { t: { value: 0 }, base: { value: new Color('#2a8a86') }, dark: { value: new Color('#1f706f') }, light: { value: new Color('#6fbfae') }, sun: { value: new Color('#e4573d') } },
  vertexShader: `varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    varying vec3 p; uniform float t; uniform vec3 base, dark, light, sun;
    float hash(vec2 v){ return fract(sin(dot(v, vec2(41.3, 289.1))) * 43758.5); }
    void main(){
      float z = p.z * 0.9;
      float row = floor(z);
      float off = hash(vec2(row, 1.));
      float x = p.x * 0.2 + off * 20. + t * (0.05 + off * 0.12) * (mod(row, 2.) * 2. - 1.);
      float f = fract(x);
      float r = hash(vec2(floor(x), row));
      float curve = abs(fract(z) - 0.5 - 0.16 * sin(f * 12.56));
      float dash = step(curve, 0.1) * step(0.45, r) * step(0.08, f) * step(f, 0.15 + 0.7 * r);
      dash *= smoothstep(-26., -4., p.z);
      vec3 c = mix(base, r > 0.72 ? light : dark, dash);
      float path = abs(p.x - 13. + sin(p.z * 1.7 + t) * 1.4) / (5. + (p.z + 30.) * 0.05);
      c = mix(c, sun, step(path, 1.) * step(0.5, fract(p.z * 0.55 + t * 0.12)) * 0.75);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});

const tower = (w, h, d, colour, line, spire = 0) => {
  const k = new Kit().box(w, h, d, colour);
  for (let y = 1; y < h - 0.6; y += 0.95) k.box(w + 0.08, 0.2, d + 0.08, line, 0, y);
  k.box(w * 0.55, 0.7, d * 0.55, colour, 0, h);
  if (spire) k.tube(0.05, 0.12, spire, colour, 0, h + 0.7, 0, 5);
  return k;
};

const sands = () => {
  const k = new Kit();
  for (const x of [-5, 0, 5]) {
    k.box(2.5, 13, 1.5, '#1b5f60', x, 0, 0.9, { rx: -0.07 });
    k.box(2.5, 13, 1.5, '#247675', x, 0, -0.5, { rx: 0.05 });
    for (let y = 1; y < 12.5; y += 1) k.box(2.56, 0.16, 1.5, '#7cc6b8', x, y, 0.98 + (6.5 - y) * 0.07);
  }
  k.box(16.5, 0.8, 2.8, '#12463f', 0.8, 13);
  k.box(15.5, 0.35, 2.2, '#58a67c', 0.8, 13.8);
  for (let x = -6; x < 8; x += 1.7) k.ball(0.45, '#2e7f68', x, 14.4, 0.2);
  return k;
};

const lotus = () => {
  const k = new Kit().tube(1.4, 1.9, 0.9, '#f3ebd2', 0, 0, 0, 10);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const h = 2.6 + Math.sin(a + 0.6) * 0.8;
    k.rod([Math.cos(a) * 0.9, 0.7, Math.sin(a) * 0.9], [Math.cos(a) * 2.7, h, Math.sin(a) * 2.7], 0.95, i % 2 ? '#f7efd6' : '#e6d4b2');
  }
  return k;
};

const supertree = (h) => {
  const k = new Kit().tube(0.35, 0.8, h, '#a8321c', 0, 0, 0, 8);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tip = [Math.cos(a) * h * 0.36, h + 0.9, Math.sin(a) * h * 0.36];
    k.rod([0, h * 0.68, 0], tip, 0.13, '#e4573d');
    k.rod(tip, [Math.cos(a + 0.45) * h * 0.36, h + 0.9, Math.sin(a + 0.45) * h * 0.36], 0.12, '#e98e7b');
  }
  return k.tube(0.75, 1, h * 0.5, '#2e7f68', 0, 0, 0, 7);
};

const crane = () => {
  const k = new Kit();
  for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) k.box(0.25, 6.5, 0.25, '#1f7a78', x, 0, z);
  return k.box(2.8, 0.35, 2.4, '#1f7a78', 0, 4).box(9, 0.35, 0.5, '#e98e7b', 1.5, 6.5).rod([0, 9, 0], [5.6, 6.7, 0], 0.13, '#1f7a78')
    .rod([0, 9, 0], [-2.8, 6.7, 0], 0.13, '#1f7a78').box(0.25, 2.6, 0.25, '#1f7a78', 0, 6.5);
};

const ship = () => {
  const rnd = random(7);
  const inks = ['#e4573d', '#f4b53f', '#f7efd6', '#58a67c', '#2b5d8c', '#e98e7b'];
  const k = new Kit().box(13, 1.1, 2.6, '#12302e', 0, 0.25).box(13.3, 0.3, 2.7, '#e4573d', 0, 0).box(1.6, 1.1, 1.8, '#12302e', 7, 0.35, 0, { ry: Math.PI / 4 });
  for (let x = -3; x < 6; x += 1.45) for (const z of [-0.65, 0.65]) for (let y = 0, top = rnd(1.4, 4); y < top; y++) k.box(1.36, 0.62, 1.2, inks[Math.floor(rnd(0, 6))], x, 1.35 + y * 0.66, z);
  return k.box(1.7, 3.6, 2.2, '#f7efd6', -5.2, 1.3).box(1.76, 0.35, 2.26, '#12463f', -5.2, 4).tube(0.35, 0.4, 1.1, '#e4573d', -5.6, 4.9);
};

export async function start(host) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 1, 260);
  scene.add(new AmbientLight('#dff3e6', 1.9));
  const light = new DirectionalLight('#fff0cf', 1.9);
  light.position.set(14, 18, 22);
  scene.add(light);

  const sun = new Mesh(new CircleGeometry(12.5, 64), new MeshBasicMaterial({ color: '#e4573d' }));
  sun.position.set(14, 8, -34);
  scene.add(sun);
  const sea = new Mesh(new PlaneGeometry(420, 200), water);
  sea.rotation.x = -Math.PI / 2;
  sea.position.z = -40;
  scene.add(sea);

  // Everything that rises out of the bay when the page opens: [object, x, z, delay, turn]
  const rising = [];
  const place = async (object, x, z, delay = 0, ry = 0) => {
    await rest();
    const g = new Group();
    g.add(object.mesh ? object.mesh() : object);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    rising.push([g, delay]);
    scene.add(g);
    return g;
  };
  const bank = new Kit().box(100, 0.7, 14, '#12463f', 0, 0, -9);
  const rnd = random(11);
  for (let i = 0; i < 90; i++) bank.ball(rnd(0.5, 1.15), rnd() > 0.5 ? '#2e7f68' : '#1b5f50', rnd(-48, 48), 1, rnd(-3.6, -2.2), { sy: 0.8 });
  await rest();
  scene.add(bank.mesh());

  const line = '#8fcfc0';
  const towers = [[-15, 9, 2.6, 0, -8], [-11.6, 12, 2.8, 3, -7], [-8, 16.2, 3.2, 0, -9], [-4.8, 13.4, 2.7, 0, -6], [-1.6, 17.4, 3.1, 3, -9.5], [1.8, 14.6, 2.9, 0, -6.5], [4.8, 11, 2.6, 0, -8], [-18.4, 7, 2.4, 0, -10], [-6.4, 11, 2.2, 0, -4.4]];
  for (const [i, [x, h, w, spire, z]] of towers.entries()) await place(tower(w, h, w, i % 3 ? '#2f8580' : '#23716f', line, spire), x, z, i * 0.09, (i % 4) * 0.12 - 0.15);
  await place(sands(), 14, -8, 0.5, -0.16);
  await place(lotus(), 6.4, -2.6, 0.9);
  await place(supertree(6.4), 25, -4, 0.8);
  await place(supertree(8.2), 28, -6, 0.95);
  await place(supertree(5.2), 22.6, -2.6, 1.1);
  await place(crane(), -36, -6, 0.6);
  await place(crane(), -43, -8, 0.7);

  const frameOfWheel = new Kit().rod([0, 7.6, 0], [-3, 0, 0], 0.4, '#f7efd6').rod([0, 7.6, 0], [3, 0, 0], 0.4, '#f7efd6');
  const flyer = await place(frameOfWheel, -25, -5, 0.3, 0.35);
  const wheel = new Kit().add(new TorusGeometry(6.4, 0.16, 5, 56), '#f7efd6').add(new TorusGeometry(5.9, 0.09, 4, 56), '#f7efd6');
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (i % 2) wheel.rod([0, 0, 0], [Math.cos(a) * 6, Math.sin(a) * 6, 0], 0.05, '#f7efd6');
    else wheel.box(0.75, 0.55, 0.6, i % 4 ? '#facb74' : '#e4573d', Math.cos(a) * 6.9, Math.sin(a) * 6.9 - 0.27);
  }
  await rest();
  const wheelMesh = wheel.mesh();
  wheelMesh.position.set(0, 7.6, 0.4);
  flyer.add(wheelMesh);

  await rest();
  const freighter = ship().mesh();
  freighter.position.z = 7;
  await rest();
  const boat = new Kit().box(3.2, 0.5, 1.1, '#a8321c', 0, 0.1).box(2, 0.7, 0.9, '#f7efd6', -0.2, 0.6).box(2.4, 0.15, 1.2, '#12463f', -0.2, 1.3).mesh();
  boat.position.z = 12.5;
  scene.add(freighter, boat);

  const birds = Array.from({ length: 6 }, (_, i) => {
    const g = new Group();
    const wings = [-1, 1].map((side) => {
      const wing = new Kit().box(0.75, 0.05, 0.24, '#12463f', side * 0.37).mesh();
      g.add(wing);
      return wing;
    });
    scene.add(g);
    return { g, wings, i };
  });

  const aim = { x: 0, y: 0, scroll: 0 };
  const now = { ...aim };
  let distance = 62;
  let lift = 0;
  const api = await stage(host, {
    // The drawn city has been standing here already, so the 3D one starts risen
    from: 4,
    scene,
    camera,
    fit(w, h) {
      const a = w / h;
      distance = a > 1.25 ? 84 : 84 + (1.25 - a) * 22;
      // Shift the lens so the waterline sits low in the frame without tilting the towers
      lift = a > 1.25 ? 0.13 : 0.17;
      camera.setViewOffset(w, h, 0, -h * lift, w, h);
    },
    frame(t, dt) {
      const k = 1 - Math.exp(-dt * 3.2);
      for (const key in now) now[key] += (aim[key] - now[key]) * k;
      const angle = now.x * 0.2;
      camera.position.set(Math.sin(angle) * distance, 5.5 - now.y * 2 + now.scroll * 15, Math.cos(angle) * distance - 8 - now.scroll * 14);
      camera.lookAt(0, 5.5 + now.scroll * 2, -8);
      water.uniforms.t.value = t;
      for (const [g, delay] of rising) {
        const p = 1 - clamp((t - delay) / 1.7);
        g.position.y = -26 * p * p * p;
      }
      sun.position.y = 7 - 10 * (1 - clamp(t / 2.6)) ** 3;
      wheelMesh.rotation.z = -t * 0.12;
      freighter.position.x = ((t * 0.9 + 40) % 110) - 55;
      freighter.position.y = Math.sin(t * 0.9) * 0.12;
      freighter.rotation.z = Math.sin(t * 0.7) * 0.008;
      boat.position.x = 45 - ((t * 1.7 + 34) % 90);
      boat.position.y = Math.sin(t * 1.6) * 0.1;
      for (const { g, wings, i } of birds) {
        const a = t * 0.16 + i * 0.2;
        g.position.set(Math.cos(a) * (20 + i), 25 + Math.sin(t * 0.5 + i) + i * 0.5, Math.sin(a) * 12 - 6);
        g.rotation.y = -a - Math.PI / 2;
        const flap = Math.sin(t * 7 + i * 2) * 0.5;
        wings[0].rotation.z = -flap;
        wings[1].rotation.z = flap;
      }
    },
  });
  addEventListener('pointermove', (e) => {
    aim.x = (e.clientX / innerWidth) * 2 - 1;
    aim.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  addEventListener('scroll', () => { aim.scroll = clamp(scrollY / innerHeight); }, { passive: true });
  return api;
}
