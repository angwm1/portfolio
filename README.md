# Portfolio

My portfolio site, styled as a vintage travel poster of Singapore, with 3D scenes built in three.js.

- `src/pages/`: the words of each page. Edit these, then run `npm run pages`
- `src/head.html`, `src/foot.html`: the parts every page shares. The menu is in `tools/build-pages.mjs`
- `index.html`, `projects/`, `experience/`, `journey/`, `about/`, `404.html`, `sitemap.xml`: the finished pages, so don’t edit them by hand
- `style.css`, `script.js`: shared by every page. The site works without the 3D
- `src/`: the 3D scenes. `harbour.js` is the hero, `line.js` is the train ride, `kit.js` is shared, and `stage.js` connects them to the page
- `js/`: the bundled scenes. Run `npm install` once, then `npm run build` after changing `src/`
- `art/`: flat scenes drawn by `npm run art`, plus the sharing image
- `shots/`: project screenshots, demo data only. `shots/small/` holds 720px copies for tiles and cards
- `fonts/`: Dela Gothic One and Hanken Grotesk, with their licences

The 3D starts once the page has loaded and gone quiet, and runs in a worker (`src/stage.js`) so it never holds up taps or scrolling. Browsers without that build it in the page in short steps. Until then `art/hero-city.svg` and `art/ride-*.webp` (stills of the first station) stand in.

The 3D is skipped for visitors who ask for reduced motion or data saving, or whose browser has no WebGL.

Preview it with `python -m http.server 4173`.
