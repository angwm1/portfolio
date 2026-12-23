// Hero depth: the name sinks behind the skyline as you scroll.
const layers = [...document.querySelectorAll('.hero [data-depth]')].filter((el) => Number(el.dataset.depth));
const still = matchMedia('(prefers-reduced-motion: reduce)');
let queued = false;
const drift = () => {
  queued = false;
  const y = still.matches ? 0 : Math.min(scrollY, innerHeight);
  for (const el of layers) el.style.transform = `translateY(${(y * el.dataset.depth * 2).toFixed(1)}px)`;
};
addEventListener('scroll', () => {
  if (!queued) requestAnimationFrame(drift);
  queued = true;
}, { passive: true });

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
