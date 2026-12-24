// Wraps every fragment in src/pages with the shared head, menu and footer, and writes the finished page.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const top = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(top, 'src', 'pages');
const site = 'https://angwm1.github.io/portfolio/';
const menu = [['projects', 'Projects'], ['experience', 'Experience'], ['journey', 'Journey'], ['about', 'About']];
const tiles = {
  chatlog: ['hive', 'chatlog-agreement', 948, 502, 'ChatLog Annotator', 'Labels student and chatbot conversations, with AI suggesting and people deciding.', 'Next.js, MongoDB, Docker'],
  'tuition-assistant': ['estate', 'tuition-update', 1500, 1411, 'Tuition Assistant', 'My AI platform for private tutors: lessons, quizzes, parent reports and invoicing.', 'Next.js, Fastify, PostgreSQL'],
  cargoflow: ['port', 'cargo-job', 1500, 970, 'CargoFlow', 'Tells a freight forwarder whether a shipment made money.', 'NestJS, React, PostgreSQL'],
  'project-inc': ['street', 'inc-dashboard', 1500, 896, 'Project INC', 'Where it started: taking ISO 9001:2015 off paper, while still a student.', 'React, Node.js, AWS'],
  'agent-launchpad': ['launch', 'agent-launchpad', 1440, 900, 'Agent Launchpad', 'Shows which step of an AI agent’s run failed, and why. A team hackathon project.', 'React, TypeScript, Docker'],
  pawmatch: ['park', 'pawmatch', 1440, 1047, 'PawMatch', 'A playdate app for dogs in Singapore. A working prototype.', 'TypeScript, Express, React Native'],
};

const pages = readdirSync(from, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => {
  const path = relative(from, dirname(join(from, f))).split(sep).join('/');
  const text = readFileSync(join(from, f), 'utf8').replaceAll('\r\n', '\n');
  const [, meta, body] = text.match(/^<!-- (\{.*\}) -->\n([\s\S]*)$/);
  return { path, body, ...JSON.parse(meta) };
});
const titleOf = (path) => pages.find((p) => p.path === path).title;

const nav = (root, path) => `<nav aria-label="Main">
${menu.map(([to, name]) => {
  const here = path === to ? ' aria-current="page"' : path.startsWith(`${to}/`) ? ' aria-current="true"' : '';
  return `<a href="${root}${to}/"${here}>${name}</a>`;
}).join('\n')}
<a class="talk" href="#contact">Contact</a>
</nav>`;
const tile = (root, name) => {
  const [art, shot, w, h, title, line, stack] = tiles[name];
  return `<a class="tile" id="${name}" href="${root}projects/${name}/">
<span class="poster"><img class="back" src="${root}art/${art}-back.svg" alt="" loading="lazy"><img class="screen" src="${root}shots/${shot}.webp" srcset="${root}shots/small/${shot}.webp 720w, ${root}shots/${shot}.webp ${w}w" sizes="(max-width: 760px) 72vw, 31vw" width="${w}" height="${h}" alt="" loading="lazy"><img class="fore" src="${root}art/${art}-front.svg" alt="" loading="lazy"></span>
<strong>${title}</strong>
<span>${line}</span>
<span class="built">${stack}</span>
</a>`;
};

const head = readFileSync(join(top, 'src', 'head.html'), 'utf8').trim();
const foot = readFileSync(join(top, 'src', 'foot.html'), 'utf8').trim();
const render = (p) => {
  const root = p.root ?? ('../'.repeat(p.path ? p.path.split('/').length : 0) || './');
  const url = site + (p.path ? `${p.path}/` : '');
  const fill = (s) => s
    .replaceAll('{{nav}}', nav(root, p.path))
    .replace(/\{\{tile:([\w-]+)\}\}/g, (_, name) => tile(root, name))
    .replaceAll('{{title}}', p.home ? 'Ang Wei Ming, full-stack developer in Singapore' : `${p.title}, Ang Wei Ming`)
    .replaceAll('{{lede}}', p.home ? 'I build the software that replaces the paperwork. Projects, experience and a 3D train ride through both.' : p.lede)
    .replaceAll('{{url}}', url)
    .replaceAll('{{root}}', root);
  const bar = `<div class="bar"><a class="home" href="{{root}}">Ang Wei Ming</a>{{nav}}</div>`;
  const up = p.up ? `<p class="up"><a href="{{root}}${p.up}/">All ${titleOf(p.up).toLowerCase()}</a></p>\n` : '';
  const next = p.next ? `\n<p class="next">Next stop <a href="{{root}}${p.next}/">${titleOf(p.next)}</a></p>` : '';
  const band = p.plain ? `<header class="band">${bar}</header>` : `<header class="band">${bar}\n${up}<h1>${p.title}</h1>\n<p class="lede">${p.lede}</p></header>`;
  const main = p.home ? p.body : `${band}\n<main id="main">\n${p.body}${next}\n</main>`;
  const redirect = p.home ? `\n${readFileSync(join(top, 'src', 'old-links.html'), 'utf8').trim()}` : '';
  return fill(`${head}${redirect}\n</head>\n<body>\n<a class="skip" href="#main">Skip to content</a>\n${main}\n${foot}\n`);
};

for (const p of pages) {
  mkdirSync(join(top, p.path), { recursive: true });
  writeFileSync(join(top, p.path, 'index.html'), render(p));
}
// GitHub Pages serves this at any address, so its links start from the site root
writeFileSync(join(top, '404.html'), render({
  path: '', root: '/portfolio/', title: 'This train doesn’t stop here', lede: 'The page has moved or never existed.',
  body: '<div class="story"><p class="big">Try the <a href="{{root}}projects/">projects</a>, my <a href="{{root}}experience/">experience</a>, or go back to the <a href="{{root}}">home page</a>.</p></div>',
}).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));
writeFileSync(join(top, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${site}${p.path ? `${p.path}/` : ''}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${pages.length} pages`);
