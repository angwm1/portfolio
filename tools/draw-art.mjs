// Draws every scene on the site as SVG. Run: node tools/draw-art.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../art/', import.meta.url));
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const r = (a, b) => a + rnd() * (b - a);
const n = (v) => Math.round(v * 10) / 10;
const rect = (x, y, w, h, f, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" ${extra}/>`;
const path = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`;
const line = (d, c, w, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" ${extra}/>`;

const W = 1600;
const H = 900;
const save = (name, body, h = H) =>
  writeFileSync(
    `${OUT}${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" preserveAspectRatio="xMidYMax slice">${body}</svg>\n`,
  );

// Flat stepped bands, the way a screen-printed poster fades a sky.
const sky = (cols, bottom) => {
  const h = bottom / cols.length;
  return cols
    .map((c, i) => {
      let d = `M0 ${n(i * h)}`;
      for (let x = 0; x <= W; x += 100) d += `L${x} ${n(i * h + (i ? Math.sin(x / 170 + i * 1.7) * 9 : 0))}`;
      return path(`${d}V${bottom + 2}H0Z`, c);
    })
    .join('');
};
const cloud = (x, y, w, c) => {
  let s = '';
  for (let i = 0; i < 4; i++) {
    const ww = w * (1 - i * 0.2);
    s += rect(x + r(-0.1, 0.25) * w, y - i * 13, ww, 15, c, 'rx="7.5"');
  }
  return s;
};
const sea = (y, h, base, dark, light) => {
  let s = rect(0, y, W, h, base);
  for (let i = 0; i < 150; i++) {
    const t = rnd() ** 1.4;
    const yy = y + 5 + t * (h - 8);
    const l = 16 + t * 90;
    const x = r(-40, W);
    s += line(`M${n(x)} ${n(yy)}q${n(l / 4)} ${n(-2 - t * 5)} ${n(l / 2)} 0t${n(l / 2)} 0`, rnd() < 0.55 ? dark : light, 1.5 + t * 2.5);
  }
  return s;
};
const blob = (x, y, rx, ry, c) => {
  const k = 16;
  let d = '';
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2;
    const m = i % 2 ? r(0.98, 1.12) : r(0.8, 0.93);
    d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * rx * m)} ${n(y + Math.sin(a) * ry * m)}`;
  }
  return path(`${d}Z`, c, `stroke="${c}" stroke-width="5" stroke-linejoin="round"`);
};
// Rain tree: a wide, flat umbrella on a forking trunk.
const rainTree = (x, y, s, [dark, mid, light, trunk]) => {
  let o = '';
  for (const [dx, dy, w] of [[-150, -205, 13], [-70, -240, 15], [20, -250, 15], [95, -235, 14], [165, -200, 12]])
    o += line(`M${x} ${y}C${x} ${n(y - 90 * s)} ${n(x + dx * 0.35 * s)} ${n(y - 130 * s)} ${n(x + dx * s)} ${n(y + dy * s)}`, trunk, w * s);
  o += path(`M${n(x - 20 * s)} ${y + 8}Q${n(x - 8 * s)} ${n(y - 60 * s)} ${n(x - 9 * s)} ${n(y - 120 * s)}H${n(x + 9 * s)}Q${n(x + 8 * s)} ${n(y - 60 * s)} ${n(x + 24 * s)} ${y + 8}Z`, trunk);
  const crown = (count, c, lift, size, spread) => {
    for (let i = 0; i < count; i++) {
      const t = r(-1, 1);
      o += blob(x + t * spread * s, y - (225 + lift + (1 - t * t) * 85 * rnd()) * s, size * r(0.75, 1.2) * s, size * 0.42 * r(0.8, 1.2) * s, c);
    }
  };
  crown(24, dark, 0, 66, 215);
  crown(18, mid, 26, 46, 195);
  crown(17, light, 48, 25, 170);
  return o;
};
const palm = (x, y, h, lean, [dark, light, trunk]) => {
  const tx = x + lean;
  const ty = y - h;
  let o = line(`M${x} ${y}Q${n(x + lean * 0.15)} ${n(y - h * 0.6)} ${n(tx)} ${n(ty)}`, trunk, h * 0.034);
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * (0.02 + (i / 12) * 0.96);
    const L = h * r(0.36, 0.46);
    const ex = tx + Math.cos(a) * L;
    const ey = ty + Math.sin(a) * L * 0.55 + L * 0.42;
    const cx = tx + Math.cos(a) * L * 0.6;
    const cy = ty + Math.sin(a) * L * 0.75;
    const c = i % 3 ? dark : light;
    o += line(`M${n(tx)} ${n(ty)}Q${n(cx)} ${n(cy)} ${n(ex)} ${n(ey)}`, c, h * 0.012);
    let leaf = '';
    for (let t = 0.18; t < 1; t += 0.075) {
      const px = (1 - t) ** 2 * tx + 2 * (1 - t) * t * cx + t * t * ex;
      const py = (1 - t) ** 2 * ty + 2 * (1 - t) * t * cy + t * t * ey;
      const l = L * 0.24 * (1.15 - t * 0.75);
      const dir = Math.cos(a) >= 0 ? 1 : -1;
      leaf += `M${n(px)} ${n(py)}l${n(dir * l * 0.45)} ${n(l)}M${n(px)} ${n(py)}l${n(dir * l * 0.75)} ${n(l * 0.35)}`;
    }
    o += line(leaf, c, h * 0.011);
  }
  return o;
};
const fern = (x, y, L, a, c) => {
  const ex = x + Math.cos(a) * L;
  const ey = y + Math.sin(a) * L + L * 0.25;
  const cx = x + Math.cos(a) * L * 0.5;
  const cy = y + Math.sin(a) * L * 0.95;
  let o = line(`M${n(x)} ${n(y)}Q${n(cx)} ${n(cy)} ${n(ex)} ${n(ey)}`, c, 4);
  for (let t = 0.12; t < 1; t += 0.07) {
    const px = (1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex;
    const py = (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ey;
    const l = L * 0.24 * (1.1 - t);
    for (const s of [-1, 1]) {
      const b = a + s * 1.05 + t * 0.5 * Math.sign(Math.cos(a));
      o += line(`M${n(px)} ${n(py)}l${n(Math.cos(b) * l)} ${n(Math.sin(b) * l)}`, c, 5.5 * (1.15 - t));
    }
  }
  return o;
};
const bigLeaf = (x, y, L, a, c, vein) => {
  const deg = n((a * 180) / Math.PI);
  let v = `M0 0H${n(L * 0.94)}`;
  for (let t = 0.2; t < 0.85; t += 0.16) v += `M${n(L * t)} 0l${n(L * 0.13)} ${n(-L * 0.15)}M${n(L * t)} 0l${n(L * 0.13)} ${n(L * 0.15)}`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${deg})">${path(`M0 0C${n(L * 0.2)} ${n(-L * 0.36)} ${n(L * 0.68)} ${n(-L * 0.3)} ${n(L)} 0C${n(L * 0.68)} ${n(L * 0.3)} ${n(L * 0.2)} ${n(L * 0.36)} 0 0Z`, c)}${line(v, vein, 2.5)}</g>`;
};
// Undergrowth: tall at the edges, low in the middle so it frames what is behind it.
const undergrowth = (base, [c1, c2, c3], edge, mid, bloom, { front = 0.48 } = {}) => {
  let o = '';
  const height = (x) => mid + (edge - mid) * Math.abs(x / W - 0.5) ** 1.6 * 3;
  const layer = (c, k, count) => {
    let d = `M0 ${base}`;
    for (let x = 0; x <= W; x += 20) d += `L${x} ${n(base - height(x) * k * r(0.5, 0.72))}`;
    o += path(`${d}V${base}Z`, c);
    for (let i = 0; i < count; i++) {
      const x = r(-20, W + 20);
      const hh = height(x) * k;
      const a = -Math.PI / 2 + r(-0.85, 0.85);
      o += rnd() < 0.55 ? fern(x, base - hh * 0.35, hh * r(0.55, 0.85), a, c) : bigLeaf(x, base - hh * 0.35, hh * r(0.4, 0.65), a, c, c === c1 ? c2 : c1);
    }
  };
  layer(c3, 1, 26);
  layer(c2, 0.78, 26);
  if (bloom)
    for (let i = 0; i < 26; i++) {
      const x = r(0, W);
      const y = base - height(x) * r(0.3, 0.62);
      for (let k = 0; k < 5; k++) o += `<circle cx="${n(x + Math.cos(k * 1.257) * 7)}" cy="${n(y + Math.sin(k * 1.257) * 7)}" r="6" fill="${bloom}"/>`;
    }
  layer(c1, front, 24);
  return o;
};
const hdb = (x, y, w, h, { wall, shade, win, lit, stripe }) => {
  let o = rect(x, y - h, w, h, wall) + rect(x + w * 0.8, y - h, w * 0.2, h, shade);
  o += rect(x + w * 0.1, y - h - 12, w * 0.16, 12, shade) + rect(x + w * 0.38, y - h, w * 0.09, h, stripe);
  const fh = 17;
  for (let yy = y - h + 8; yy < y - 26; yy += fh) {
    o += rect(x, yy + 11, w * 0.8, 2.5, shade);
    for (let xx = x + 6; xx < x + w * 0.76; xx += 13) {
      if (xx > x + w * 0.36 && xx < x + w * 0.48) continue;
      o += rect(xx, yy, 7.5, 8, lit && rnd() < 0.42 ? lit : win);
    }
  }
  for (let xx = x + 4; xx < x + w - 6; xx += 18) o += rect(xx, y - 18, 10, 18, win);
  return o;
};
const towers = (list, y, c, win) =>
  list
    .map(([x, w, h, top]) => {
      let o = rect(x, y - h, w, h, c);
      if (top === 'slant') o += path(`M${x} ${y - h + 1}L${x + w} ${y - h - w * 0.6}V${y - h + 1}Z`, c);
      if (top === 'mast') o += rect(x + w / 2 - 1.5, y - h - 34, 3, 36, c);
      if (win) for (let yy = y - h + 9; yy < y - 8; yy += 13) o += rect(x + 5, yy, w - 10, 3, win);
      return o;
    })
    .join('');
const sands = (x, y, s, c, win) => {
  let o = '';
  for (const i of [0, 1, 2]) {
    const bx = x + i * 78 * s;
    o += path(`M${n(bx)} ${y}L${n(bx + 9 * s)} ${n(y - 185 * s)}H${n(bx + 40 * s)}L${n(bx + 52 * s)} ${y}Z`, c);
    for (let k = 1; k < 14; k++) o += rect(bx + 13 * s, y - k * 13 * s, 24 * s, 2.5 * s, win);
  }
  return o + path(`M${n(x - 22 * s)} ${n(y - 196 * s)}H${n(x + 246 * s)}Q${n(x + 226 * s)} ${n(y - 180 * s)} ${n(x + 200 * s)} ${n(y - 180 * s)}H${n(x)}Q${n(x - 14 * s)} ${n(y - 182 * s)} ${n(x - 22 * s)} ${n(y - 196 * s)}Z`, c);
};
const crane = (x, y, s, c, hi) => {
  const p = (pts, w, col = c) => line(pts.map(([a, b], i) => `${i ? 'L' : 'M'}${n(x + a * s)} ${n(y - b * s)}`).join(''), col, w * s);
  return (
    p([[0, 0], [12, 190]], 9) + p([[95, 0], [83, 190]], 9) + p([[4, 70], [91, 70]], 7) + p([[4, 70], [87, 130]], 4) + p([[91, 70], [8, 130]], 4) +
    p([[8, 130], [87, 130]], 7) + p([[-190, 190], [160, 190]], 11, hi) + p([[48, 190], [48, 285]], 8) + p([[48, 285], [-170, 192]], 3.5) +
    p([[48, 285], [-70, 192]], 3.5) + p([[48, 285], [150, 192]], 3.5) + rect(x + 95 * s, y - 218 * s, 48 * s, 26 * s, hi) + rect(x - 95 * s, y - 188 * s, 24 * s, 22 * s, c)
  );
};
const BOX = ['#E4573D', '#F4B53F', '#1F7A78', '#F3EBD2', '#2B5D8C', '#E98E7B'];
const boxes = (x, y, cols, rows, w, h, ragged = true) => {
  let o = '';
  for (let i = 0; i < cols; i++) {
    const top = ragged ? Math.floor(r(rows * 0.45, rows + 0.99)) : rows;
    for (let j = 0; j < top; j++) {
      const bx = x + i * w;
      const by = y - (j + 1) * h;
      o += rect(bx, by, w - 1.5, h - 1.5, BOX[Math.floor(rnd() * BOX.length)]);
      for (let k = 1; k < 6; k++) o += rect(bx + (k * w) / 6, by + 2, 1.4, h - 5, '#0E3B39', 'opacity=".28"');
    }
  }
  return o;
};
const ship = (x, y, s, hull) =>
  boxes(x + 60 * s, y - 40 * s, 13, 5, 30 * s, 15 * s) +
  rect(x + 462 * s, y - 150 * s, 46 * s, 112 * s, '#F3EBD2') + rect(x + 454 * s, y - 158 * s, 62 * s, 13 * s, hull) + rect(x + 474 * s, y - 188 * s, 20 * s, 32 * s, '#E4573D') +
  path(`M${n(x)} ${n(y - 52 * s)}L${n(x + 40 * s)} ${n(y - 40 * s)}H${n(x + 545 * s)}L${n(x + 528 * s)} ${y + 6}H${n(x + 38 * s)}Z`, hull) +
  rect(x + 36 * s, y - 6 * s, 494 * s, 12 * s, '#E4573D');
const shophouse = (x, y, w, h, wall, trim, shutter) => {
  const g = h * 0.34;
  let o = rect(x, y - h, w, h, wall) + rect(x - 3, y - h - 12, w + 6, 16, trim);
  o += path(`M${x + w * 0.22} ${y - h - 11}Q${x + w * 0.27} ${y - h - 52} ${x + w / 2} ${y - h - 58}Q${x + w * 0.73} ${y - h - 52} ${x + w * 0.78} ${y - h - 11}Z`, wall, `stroke="${trim}" stroke-width="6"`);
  o += `<circle cx="${n(x + w / 2)}" cy="${n(y - h - 29)}" r="8" fill="${trim}"/>`;
  const floors = Math.round((h - g) / 140);
  for (let f = 0; f < floors; f++) {
    const fy = y - g - (f + 1) * ((h - g) / floors) + 24;
    const wh = (h - g) / floors - 52;
    for (let i = 0; i < 3; i++) {
      const ww = w * 0.2;
      const wx = x + w * 0.11 + i * w * 0.29;
      o += path(`M${n(wx - 5)} ${n(fy + wh + 4)}V${n(fy)}Q${n(wx - 5)} ${n(fy - 20)} ${n(wx + ww / 2)} ${n(fy - 20)}T${n(wx + ww + 5)} ${n(fy)}V${n(fy + wh + 4)}Z`, trim);
      o += rect(wx, fy, ww, wh, shutter) + rect(wx + ww / 2 - 1.5, fy, 3, wh, trim);
      for (let k = 7; k < wh - 3; k += 7) o += rect(wx + 3, fy + k, ww - 6, 2, trim, 'opacity=".55"');
    }
    o += rect(x, fy + wh + 14, w, 7, trim);
  }
  o += path(`M${x + 12} ${y}V${n(y - g * 0.55)}Q${x + 12} ${n(y - g * 0.88)} ${x + w / 2} ${n(y - g * 0.88)}T${x + w - 12} ${n(y - g * 0.55)}V${y}Z`, '#123F3C');
  o += rect(x + w * 0.24, y - g * 0.56, w * 0.52, g * 0.56, shutter) + rect(x + w / 2 - 2, y - g * 0.56, 4, g * 0.56, trim);
  return o;
};
// NTU's Hive: tapered towers of stacked, curved classrooms.
const hive = (x, y, w, tiers, wall, shade, glass) => {
  let o = '';
  const h = 46;
  for (let i = 0; i < tiers; i++) {
    const ww = w * (0.68 + (i / tiers) * 0.36);
    const yy = y - (i + 1) * h;
    const off = (i % 2 ? 1 : -1) * w * 0.025;
    o += path(`M${n(x - ww * 0.42 + off)} ${yy + h}H${n(x + ww * 0.42 + off)}V${yy + h - 10}H${n(x - ww * 0.42 + off)}Z`, glass);
    o += path(`M${n(x - ww / 2 + off)} ${yy}Q${n(x + off)} ${yy + 13} ${n(x + ww / 2 + off)} ${yy}L${n(x + ww * 0.46 + off)} ${yy + h - 10}Q${n(x + off)} ${yy + h + 5} ${n(x - ww * 0.46 + off)} ${yy + h - 10}Z`, wall);
    o += path(`M${n(x + ww * 0.2 + off)} ${yy + 8}Q${n(x + ww * 0.38 + off)} ${yy + 6} ${n(x + ww / 2 + off)} ${yy}L${n(x + ww * 0.46 + off)} ${yy + h - 10}Q${n(x + ww * 0.34 + off)} ${yy + h - 4} ${n(x + ww * 0.2 + off)} ${yy + h - 2}Z`, shade);
    for (let k = 1; k < 9; k++) o += line(`M${n(x - ww / 2 + (k * ww) / 9 + off)} ${yy + 12}v${h - 24}`, shade, 2);
  }
  return o;
};
const hill = (y, amp, c, k) => {
  let d = `M0 ${H}V${y}`;
  for (let x = 0; x <= W; x += 25) d += `L${x} ${n(y - Math.sin(x / k + k) * amp - Math.sin(x / 47) * 7 - rnd() * 9)}`;
  return path(`${d}V${H}Z`, c);
};

const JUNGLE = ['#0B312E', '#14504A', '#22716A'];
const RAIN = ['#12463F', '#1F6B5B', '#58A67C', '#1B3431'];

// Hero, split into layers so the name can sit behind the skyline.
seed = 11;
save('hero-sky', sky(['#7CC6B8', '#95D0BD', '#AFDAC2', '#C9E2C2', '#E2E6B9', '#F5DD9C', '#FACB74'], 700) + `<circle cx="1130" cy="560" r="150" fill="#E4573D"/>` + cloud(60, 500, 260, '#F3EBC4') + cloud(860, 585, 330, '#FBE3A4') + cloud(1310, 470, 230, '#F3EBC4'));
seed = 23;
save('hero-city',
  towers([[560, 44, 150], [612, 38, 205, 'mast'], [655, 52, 208], [712, 42, 318, 'slant'], [759, 46, 236], [810, 38, 338, 'mast'], [853, 54, 262], [909, 42, 170, 'slant'], [957, 50, 130]], 662, '#2F8580', '#55A398') +
  sands(1050, 662, 0.82, '#216B69', '#4C9A92') +
  hdb(1330, 662, 120, 175, { wall: '#DCE7C8', shade: '#A9CBB4', win: '#3D8A84', stripe: '#E98E7B' }) + hdb(1462, 662, 150, 215, { wall: '#EFE9C6', shade: '#BBD3B4', win: '#3D8A84', stripe: '#F4B53F' }) +
  crane(120, 662, 0.78, '#17595A', '#E4573D') + crane(300, 662, 0.66, '#216B69', '#E98E7B') + crane(440, 662, 0.55, '#2F8580', '#E98E7B') +
  sea(660, 240, '#2A8A86', '#1D706F', '#7CC6B8') + ship(610, 752, 0.62, '#123F3C'));
seed = 37;
save('hero-trees', rainTree(150, 850, 1.22, RAIN) + rainTree(1480, 860, 1.12, RAIN) + palm(1240, 850, 330, 46, ['#12463F', '#2E7F68', '#1B3431']) + palm(385, 850, 270, -34, ['#12463F', '#2E7F68', '#1B3431']) + undergrowth(H, JUNGLE, 260, 200, null, { front: 0.95 }));

// CargoFlow: the port at sunset.
seed = 41;
save('port-back', sky(['#F2A65A', '#F5B565', '#F8C574', '#FAD68B', '#FCE5A8'], 560) + `<circle cx="820" cy="430" r="170" fill="#E4573D"/>` + cloud(140, 210, 300, '#FBDD9C') + cloud(1120, 160, 340, '#FBDD9C') +
  towers([[640, 40, 60], [700, 60, 90], [780, 40, 70], [900, 50, 84], [990, 70, 56]], 540, '#D98A5C') + sea(536, 370, '#1F7A78', '#176362', '#F3C06D') + ship(420, 640, 1.35, '#123F3C') +
  crane(150, 700, 1.75, '#0F4846', '#E4573D') + crane(1390, 700, 1.6, '#0F4846', '#F4B53F') + rect(0, 700, W, 200, '#3E5B52') + rect(0, 700, W, 9, '#F4B53F') + boxes(-20, 800, 5, 3, 120, 52) + boxes(1130, 800, 5, 3, 120, 52));
seed = 43;
save('port-front', undergrowth(H, JUNGLE, 250, 85, '#E98E7B'));

// Tuition Assistant: an HDB estate at dusk, lights on.
seed = 53;
const dusk = { wall: '#6E7FB0', shade: '#53639A', win: '#36427A', lit: '#FFD772', stripe: '#E98E7B' };
save('estate-back', sky(['#28306B', '#3A3F80', '#574F93', '#7D619E', '#AB78A2', '#DB949B', '#F6B58F'], 640) + `<circle cx="1210" cy="170" r="52" fill="#FBE9B7"/>` + cloud(180, 330, 300, '#9A6EA3') + cloud(980, 400, 360, '#C487A3') +
  hdb(40, 720, 230, 420, dusk) + hdb(300, 720, 180, 330, { ...dusk, wall: '#7C8ABA', stripe: '#F4B53F' }) + hdb(510, 720, 250, 480, dusk) + hdb(800, 720, 190, 360, { ...dusk, wall: '#7C8ABA', stripe: '#58A67C' }) + hdb(1020, 720, 240, 440, dusk) + hdb(1300, 720, 260, 380, { ...dusk, wall: '#7C8ABA', stripe: '#F4B53F' }) +
  rect(0, 716, W, 190, '#1E3F4C') + rainTree(120, 800, 0.95, ['#152F4A', '#1F4A5C', '#3A7A78', '#141F3A']) + rainTree(1470, 810, 1, ['#152F4A', '#1F4A5C', '#3A7A78', '#141F3A']));
seed = 59;
save('estate-front', undergrowth(H, ['#0D2138', '#163A4E', '#23586A'], 260, 85, '#E98E7B'));

// ChatLog Annotator: NTU's Hive among trees, clear morning.
seed = 61;
save('hive-back', sky(['#6FBFC4', '#86CBC9', '#A0D6CD', '#BCE1D0', '#D9EBD2'], 620) + cloud(110, 190, 330, '#F2F6E3') + cloud(1090, 240, 380, '#F2F6E3') + hill(520, 40, '#7DBB9A', 190) + hill(590, 34, '#4F9C80', 130) +
  hive(250, 780, 250, 9, '#D9C4A0', '#B79C78', '#2F6F70') + hive(520, 780, 230, 7, '#E6D4B2', '#C4AA85', '#2F6F70') + hive(1080, 780, 240, 8, '#E6D4B2', '#C4AA85', '#2F6F70') + hive(1360, 780, 270, 10, '#D9C4A0', '#B79C78', '#2F6F70') +
  rect(0, 776, W, 130, '#2B7A66') + rainTree(20, 830, 0.85, RAIN) + rainTree(1590, 830, 0.9, RAIN));
seed = 67;
save('hive-front', undergrowth(H, JUNGLE, 250, 85, '#F3EBC4'));

// Project INC: a shophouse street at first light.
seed = 71;
const row = [['#F0A79A', '#F7EFD6', '#1F7A78'], ['#8CCBBB', '#F7EFD6', '#D4513B'], ['#F6C763', '#F7EFD6', '#2B5D8C'], ['#9DB9DC', '#F7EFD6', '#12463F'], ['#F3D9C0', '#1F7A78', '#1F7A78'], ['#EE8C74', '#F7EFD6', '#12463F'], ['#A9D3A0', '#F7EFD6', '#D4513B'], ['#F6C763', '#1F7A78', '#F0A79A']];
save('street-back', sky(['#F9D98C', '#FAE09F', '#FBE7B4', '#FCEEC9'], 640) + `<circle cx="800" cy="200" r="110" fill="#E4573D"/>` + towers([[330, 80, 560], [430, 64, 620, 'slant'], [980, 90, 590, 'mast'], [1090, 60, 520]], 800, '#F0C98A') +
  row.map(([a, b, c], i) => shophouse(i * 200, 790, 200, i % 3 === 1 ? 520 : 450, a, b, c)).join('') + rect(0, 786, W, 120, '#C9B79A') + rect(0, 786, W, 12, '#F7EFD6') + palm(60, 850, 470, 44, ['#12463F', '#2E7F68', '#3A3A2C']) + palm(1545, 850, 500, -50, ['#12463F', '#2E7F68', '#3A3A2C']));
seed = 73;
save('street-front', undergrowth(H, JUNGLE, 250, 80, '#E4573D'));

// PawMatch: a neighbourhood park in the morning.
seed = 83;
const early = { wall: '#F7EFD6', shade: '#E6D4B2', win: '#7CC6B8', stripe: '#E98E7B' };
save('park-back', sky(['#F6B58F', '#F8C59A', '#FAD6A8', '#FBE4BC', '#FCEFD3'], 660) + `<circle cx="380" cy="300" r="120" fill="#E4573D"/>` + cloud(720, 170, 340, '#FDF3DC') + cloud(1180, 290, 300, '#FDF3DC') +
  hdb(560, 640, 170, 230, early) + hdb(760, 640, 220, 300, { ...early, stripe: '#F4B53F' }) + hdb(1010, 640, 180, 210, early) + hill(600, 26, '#8CC29A', 210) + hill(660, 22, '#58A67C', 150) +
  path(`M700 ${H}Q760 760 900 712T1010 668H1040Q1010 720 960 760T980 ${H}Z`, '#F3E3BC') + rainTree(130, 800, 1.1, RAIN) + rainTree(1420, 790, 1.15, RAIN) + rainTree(1130, 712, 0.42, RAIN) + rainTree(520, 716, 0.4, RAIN));
seed = 89;
save('park-front', undergrowth(H, JUNGLE, 250, 85, '#F4B53F'));

// Agent Launchpad: a rocket on its pad before dawn.
seed = 97;
const stars = Array.from({ length: 70 }, () => `<circle cx="${n(r(0, W))}" cy="${n(r(10, 420))}" r="${n(r(1.2, 3.2))}" fill="#FBE9B7"/>`).join('');
const rocket = (x, y) =>
  path(`M${x - 46} ${y - 40}L${x - 92} ${y + 6}V${y - 74}Q${x - 84} ${y - 120} ${x - 46} ${y - 150}Z`, '#A8321C') + path(`M${x + 46} ${y - 40}L${x + 92} ${y + 6}V${y - 74}Q${x + 84} ${y - 120} ${x + 46} ${y - 150}Z`, '#A8321C') +
  path(`M${x - 50} ${y - 24}V${y - 430}Q${x - 46} ${y - 560} ${x} ${y - 640}Q${x + 46} ${y - 560} ${x + 50} ${y - 430}V${y - 24}Z`, '#F7EFD6') + path(`M${x + 14} ${y - 24}V${y - 610}Q${x + 47} ${y - 540} ${x + 50} ${y - 430}V${y - 24}Z`, '#E6D4B2') +
  path(`M${x - 42} ${y - 500}Q${x - 28} ${y - 590} ${x} ${y - 640}Q${x + 28} ${y - 590} ${x + 42} ${y - 500}Z`, '#E4573D') + rect(x - 50, y - 210, 100, 26, '#E4573D') + `<circle cx="${x}" cy="${y - 400}" r="25" fill="#1F7A78" stroke="#0B312E" stroke-width="8"/>` + rect(x - 34, y - 24, 68, 24, '#0B312E');
const gantry = (x, y, h) => {
  let o = rect(x, y - h, 9, h, '#E4573D') + rect(x + 71, y - h, 9, h, '#E4573D');
  for (let k = 0; k < h - 40; k += 60) o += line(`M${x + 4} ${y - k}L${x + 75} ${y - k - 60}M${x + 75} ${y - k}L${x + 4} ${y - k - 60}M${x + 4} ${y - k - 60}H${x + 75}`, '#E98E7B', 4);
  return o + rect(x + 70, y - h * 0.72, 130, 10, '#E98E7B') + rect(x + 70, y - h * 0.4, 130, 10, '#E98E7B');
};
save('launch-back', sky(['#12324F', '#184663', '#1F5E74', '#2F7D82', '#5FA692', '#A9CF9F', '#F5DD9C'], 700) + stars + cloud(120, 470, 320, '#3D8A84') + cloud(560, 540, 280, '#7DBB9A') +
  hill(650, 24, '#1B5F60', 190) + sea(690, 60, '#1F7A78', '#176362', '#7CC6B8') + rect(0, 742, W, 170, '#12463F') + gantry(1210, 752, 640) + rocket(1430, 730) + rect(1180, 730, 380, 28, '#0B312E') +
  towers([[60, 90, 70], [170, 130, 46], [330, 60, 96, 'mast'], [420, 120, 54]], 746, '#17595A', '#FFD772'));
seed = 101;
save('launch-front', undergrowth(H, JUNGLE, 230, 80, '#FACB74'));
