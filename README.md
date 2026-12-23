# Portfolio

My portfolio site, styled as a vintage travel poster of Singapore, with 3D scenes built in three.js.

- `index.html`, `style.css`, `script.js`: the site, which works without the 3D
- `src/`: the 3D scenes. `harbour.js` is the hero, `line.js` is the train ride, `kit.js` is shared
- `js/`: the bundled scenes. Run `npm install` once, then `npm run build` after changing `src/`
- `art/`: flat scenes drawn by `npm run art`, plus the sharing image
- `shots/`: project screenshots, demo data only

The 3D is skipped for visitors who ask for reduced motion or data saving, or whose browser has no WebGL.

Preview it with `python -m http.server 4173`.
