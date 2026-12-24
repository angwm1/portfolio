const still = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const saved = () => { try { return localStorage.getItem('motion'); } catch { return null; } };
// Motion is on unless the visitor paused it here or asked their device for less
let moving = saved() ? saved() === 'on' : !still.matches;

// Only a hint: opening a real WebGL context here would hold up the page. A scene that can't start keeps its artwork
const can3D = !navigator.connection?.saveData && 'WebGL2RenderingContext' in window;

// The 3D waits until everything else has loaded and the browser has nothing better to do
const usable = new Promise((done) => {
  const settle = () => (window.requestIdleCallback ? requestIdleCallback(done, { timeout: 3000 }) : setTimeout(done, 300));
  if (document.readyState === 'complete') settle();
  else addEventListener('load', settle, { once: true });
});

// Hero depth: the name sinks behind the skyline as you scroll.
const layers = [...document.querySelectorAll('.hero [data-depth]')].filter((el) => Number(el.dataset.depth));
let queued = false;
const drift = () => {
  queued = false;
  const y = moving ? Math.min(scrollY, innerHeight) : 0;
  for (const el of layers) el.style.transform = `translateY(${(y * el.dataset.depth * 2).toFixed(1)}px)`;
};
addEventListener('scroll', () => {
  if (!queued) requestAnimationFrame(drift);
  queued = true;
}, { passive: true });

// Runs a scene in a worker, so building and drawing it never holds up the page. Browsers that can't do that run it here
const stageUrl = new URL('js/stage.js', document.currentScript.src);
const open3D = (host, scene, { onReady, onStop, onFail }) => {
  const latest = new Map();
  let send;
  const say = (...message) => {
    latest.set(message[0], message);
    send?.(message);
  };
  const begin = async (inWorker) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    let worker;
    let failed = false;
    const hear = ([name, value]) => {
      if (failed) return;
      if (name === 'ready') onReady();
      if (name === 'stop') onStop(value);
      if (name !== 'failed') return;
      failed = true;
      send = null;
      worker?.terminate();
      canvas.remove();
      if (inWorker) begin(false);
      else {
        console.warn('3D unavailable, keeping the artwork', value);
        onFail();
      }
    };
    try {
      if (inWorker) {
        worker = new Worker(stageUrl, { type: 'module' });
        worker.onmessage = ({ data }) => hear(data);
        worker.onerror = () => hear(['failed', 'worker']);
      }
      const view = { canvas: inWorker ? canvas.transferControlToOffscreen() : canvas, w: host.clientWidth, h: host.clientHeight, ratio: devicePixelRatio };
      if (inWorker) worker.postMessage(['start', scene, view], [view.canvas]);
      const here = inWorker ? null : (await import(stageUrl)).open(hear);
      send = inWorker ? (message) => worker.postMessage(message) : here;
      here?.(['start', scene, view]);
      for (const message of latest.values()) send(message);
    } catch (error) {
      hear(['failed', String(error)]);
    }
  };
  let onScreen = false;
  const look = () => say('see', onScreen && !document.hidden);
  new ResizeObserver(() => say('resize', host.clientWidth, host.clientHeight)).observe(host);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    look();
  }).observe(host);
  document.addEventListener('visibilitychange', look);
  begin('Worker' in window && 'transferControlToOffscreen' in HTMLCanvasElement.prototype);
  return say;
};

// The 3D harbour. The drawn city stands in until it is ready
let harbour;
const setSail = async () => {
  const host = document.querySelector('.harbour');
  if (harbour || !can3D || !host) return;
  harbour = () => {};
  await usable;
  harbour = open3D(host, 'harbour', {
    onReady: () => document.querySelector('.hero').classList.add('sailing'),
    onFail: () => { for (const b of toggles) b.hidden = true; },
  });
  harbour('setMoving', moving);
  addEventListener('pointermove', (e) => harbour('point', (e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  addEventListener('scroll', () => harbour('scroll', scrollY / innerHeight), { passive: true });
  harbour('scroll', scrollY / innerHeight);
};

// The train ride. The list in the page is the content; the ride only stages it.
const journey = document.querySelector('.journey');
let changeRide;
if (journey) {
  const ride = journey.querySelector('.ride');
  const stations = [...journey.querySelectorAll('.line li')];
  const map = journey.querySelector('.map');
  const choice = journey.querySelector('.switch');
  let train;
  let riding3D = false;
  let asList = false;
  const rideTop = () => ride.getBoundingClientRect().top + scrollY;
  const rideLength = () => ride.offsetHeight - innerHeight;
  const showStop = (stop) => {
    stations.forEach((li, i) => li.classList.toggle('here', i === stop));
    [...map.children].forEach((b, i) => (i === stop ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    journey.classList.toggle('dusk', stop > 5 && riding3D);
  };
  stations.forEach((li, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', li.querySelector('h2').textContent);
    b.title = li.querySelector('h2').textContent;
    b.addEventListener('click', () => scrollTo({ top: rideTop() + (rideLength() * i) / (stations.length - 1), behavior: moving ? 'smooth' : 'auto' }));
    map.append(b);
  });
  const follow = () => {
    if (!journey.classList.contains('riding')) return;
    const at = ((scrollY - rideTop()) / rideLength()) * (stations.length - 1);
    train?.('go', at);
    if (!riding3D) showStop(Math.min(stations.length - 1, Math.max(0, Math.round(at))));
  };
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);

  const layout = () => {
    const riding = can3D && moving && !asList && innerHeight >= 560;
    journey.classList.toggle('riding', riding);
    journey.classList.toggle('listed', !riding);
    map.hidden = !riding;
    choice.hidden = !can3D || !moving || innerHeight < 560;
    choice.textContent = asList ? 'Ride the train instead' : 'Show as a list';
  };
  choice.addEventListener('click', () => {
    asList = !asList;
    layout();
    if (!asList) board();
    journey.scrollIntoView({ behavior: 'auto' });
    follow();
  });
  const board = async () => {
    if (train || !journey.classList.contains('riding')) return;
    train = () => {};
    await usable;
    const host = journey.querySelector('.view');
    train = open3D(host, 'line', {
      onReady: () => {
        riding3D = true;
        host.classList.add('aboard');
        follow();
      },
      onStop: showStop,
      onFail: () => {
        asList = true;
        layout();
        choice.hidden = true;
      },
    });
    follow();
  };
  showStop(0);
  layout();
  new IntersectionObserver((entries, watch) => {
    if (entries.some((e) => e.isIntersecting) && journey.classList.contains('riding')) {
      watch.disconnect();
      board();
    }
  }, { rootMargin: '150% 0px' }).observe(journey);
  changeRide = () => {
    const before = journey.getBoundingClientRect();
    layout();
    // Keep the reader's place when the ride above them folds into a list
    if (before.bottom < 0) scrollBy({ top: journey.getBoundingClientRect().bottom - before.bottom, behavior: 'instant' });
    if (moving) { board(); follow(); }
  };
}

// Project scenes turn a little towards the pointer
for (const scene of document.querySelectorAll('.scene')) {
  const deck = scene.querySelector('.deck');
  scene.addEventListener('pointermove', (e) => {
    if (!moving || e.pointerType === 'touch') return;
    const box = scene.getBoundingClientRect();
    deck.style.setProperty('--ry', `${(((e.clientX - box.left) / box.width - 0.5) * 9).toFixed(2)}deg`);
    deck.style.setProperty('--rx', `${((0.5 - (e.clientY - box.top) / box.height) * 6).toFixed(2)}deg`);
  });
  scene.addEventListener('pointerleave', () => {
    deck.style.removeProperty('--ry');
    deck.style.removeProperty('--rx');
  });
}

// One button stops everything that moves on its own
const toggles = document.querySelectorAll('.motion');
const applyMotion = () => {
  root.classList.toggle('pop', moving);
  for (const b of toggles) b.textContent = moving ? 'Pause animation' : 'Play animation';
  harbour?.('setMoving', moving);
  drift();
};
const flip = () => {
  moving = !moving;
  try { localStorage.setItem('motion', moving ? 'on' : 'off'); } catch { /* private mode */ }
  applyMotion();
  changeRide?.();
  if (moving) setSail();
};
for (const b of toggles) {
  b.hidden = !can3D;
  b.addEventListener('click', flip);
}
applyMotion();
if (moving) setSail();

// Videos load from YouTube only when asked for; without JavaScript the link opens YouTube
for (const film of document.querySelectorAll('.film')) {
  film.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${film.dataset.video}?autoplay=1&rel=0`;
    frame.title = 'Autonomous robot car video';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const box = document.createElement('div');
    box.className = 'film';
    box.append(frame);
    film.replaceWith(box);
    frame.focus();
  });
}

// Copying helps anyone whose browser has no email app set up
const copy = document.querySelector('.copy');
if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    let said = 'Copied';
    try { await navigator.clipboard.writeText('angwm555@gmail.com'); } catch { said = 'Couldn’t copy'; }
    copy.textContent = said;
    setTimeout(() => { copy.textContent = 'Copy email'; }, 2500);
  });
}

// Screenshot viewer
const viewer = document.querySelector('#viewer');
for (const shot of document.querySelectorAll('.shot')) {
  shot.addEventListener('click', () => {
    const from = shot.querySelector('img');
    const to = viewer.querySelector('img');
    to.src = from.src;
    to.alt = from.alt;
    viewer.querySelector('p').textContent = shot.dataset.caption;
    viewer.showModal();
  });
}
viewer.addEventListener('click', (e) => {
  if (e.target === viewer) viewer.close();
});
