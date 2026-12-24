// Runs one scene and talks to the page in messages, so the scene can live in a worker or, in older browsers, in the page.
const scenes = { harbour: () => import('./harbour.js'), line: () => import('./line.js') };

export const open = (tell) => {
  let scene;
  const early = [];
  return async ([name, ...args]) => {
    if (name !== 'start') {
      if (scene) scene[name]?.(...args);
      else early.push([name, args]);
      return;
    }
    try {
      const { start } = await scenes[args[0]]();
      scene = await start(args[1], (...message) => tell(message));
      for (const [method, values] of early) scene[method]?.(...values);
    } catch (error) {
      tell(['failed', String(error)]);
    }
  };
};

if (typeof document === 'undefined') {
  const hear = open((message) => postMessage(message));
  onmessage = ({ data }) => hear(data);
}
