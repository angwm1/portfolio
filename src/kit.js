// Shared pieces for the 3D scenes: flat poster colours, merged geometry, one render loop per canvas.
import {
  BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, DataTexture, Euler, IcosahedronGeometry,
  Matrix4, Mesh, MeshBasicMaterial, MeshToonMaterial, NearestFilter, Quaternion, RedFormat, Vector3, WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Three steps of light, like three inks on a screen print
const steps = new DataTexture(new Uint8Array([70, 165, 255]), 3, 1, RedFormat);
steps.minFilter = steps.magFilter = NearestFilter;
steps.needsUpdate = true;
export const ink = new MeshToonMaterial({ vertexColors: true, gradientMap: steps });
export const glow = new MeshBasicMaterial({ vertexColors: true });

export const random = (seed) => {
  const next = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return (a = 0, b = 1) => a + next() * (b - a);
};
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Hands the page back to the visitor between pieces of building work, so taps and scrolling never wait long
let since = 0;
export const rest = async () => {
  if (performance.now() - since < 8) return;
  await (globalThis.scheduler?.yield?.() ?? new Promise((done) => { setTimeout(done); }));
  since = performance.now();
};
export const smooth = (t) => t * t * (3 - 2 * t);

// Collects coloured shapes and merges them, so a whole building costs one draw call
export class Kit {
  parts = [];
  add(geometry, colour, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)));
    g.computeVertexNormals();
    const c = new Color(colour);
    const count = g.attributes.position.count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colours, i * 3);
    g.setAttribute('color', new BufferAttribute(colours, 3));
    this.parts.push(g);
    return this;
  }
  // x, z are the centre; y is the base
  box(w, h, d, colour, x = 0, y = 0, z = 0, turn) {
    return this.add(new BoxGeometry(w, h, d), colour, x, y + h / 2, z, turn);
  }
  tube(top, bottom, h, colour, x = 0, y = 0, z = 0, sides = 10, turn) {
    return this.add(new CylinderGeometry(top, bottom, h, sides), colour, x, y + h / 2, z, turn);
  }
  cone(r, h, colour, x = 0, y = 0, z = 0, sides = 7) {
    return this.add(new ConeGeometry(r, h, sides), colour, x, y + h / 2, z);
  }
  ball(r, colour, x = 0, y = 0, z = 0, turn) {
    return this.add(new IcosahedronGeometry(r, 1), colour, x, y, z, turn);
  }
  rod(a, b, w, colour) {
    const from = new Vector3(...a);
    const along = new Vector3(...b).sub(from);
    const g = new BoxGeometry(w, along.length(), w).toNonIndexed();
    g.applyMatrix4(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize())));
    return this.add(g, colour, ...from.addScaledVector(along, 0.5).toArray());
  }
  tree(x, y, z, s, dark, light) {
    this.tube(0.14 * s, 0.24 * s, 1.6 * s, '#0b312e', x, y, z, 5);
    this.ball(1.2 * s, dark, x, y + 2.1 * s, z, { sy: 0.6 });
    return this.ball(0.85 * s, light, x + 0.25 * s, y + 2.6 * s, z + 0.2 * s, { sy: 0.55 });
  }
  mesh(material = ink) {
    const mesh = new Mesh(mergeGeometries(this.parts), material);
    this.parts = [];
    return mesh;
  }
}

// Resolves once the scene is ready to draw, then draws only while the canvas is on screen.
// `frame(time, dt, moving)` runs before each draw.
export async function stage(host, { scene, camera, fit, frame, from = 0 }) {
  await rest();
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  await rest();
  await renderer.compileAsync(scene, camera);
  let visible = false;
  let moving = true;
  let last = 0;
  let time = from;
  let queued = 0;
  let ratio = Math.min(devicePixelRatio, 1.75);
  let slow = 0;

  const draw = (now) => {
    queued = 0;
    const gap = now - last;
    const dt = Math.min(gap / 1000, 0.05);
    last = now;
    if (moving) time += dt;
    // A struggling device gets fewer pixels rather than fewer frames
    slow = gap > 34 && gap < 400 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      slow = 0;
      size();
    }
    frame(time, dt, moving);
    renderer.render(scene, camera);
    if (moving) wake();
  };
  const wake = () => {
    if (visible && !document.hidden && !queued) queued = requestAnimationFrame(draw);
  };
  const size = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fit(w, h);
    camera.updateProjectionMatrix();
    wake();
  };
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(host);
  document.addEventListener('visibilitychange', wake);
  size();
  return {
    canvas,
    wake,
    setMoving(value) {
      moving = value;
      wake();
    },
  };
}
