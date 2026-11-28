// Turkey Run — the farm itself: what scrolls past, and how the farmer closes in.
// Obstacles are plain data ({kind, x, w, h, ...}); the renderer draws them,
// the physics in main.js only ever reads these numbers.
import { CFG } from './config.js';
import { makeRng, pick, range } from './random.js';

// Every obstacle's body box, measured from the ground up. The knife is the odd
// one: it hangs in the air at head height, so you duck under it instead of
// jumping it — its box starts above the ground.
export const OBSTACLES = {
  hay:     { w: 92,  h: 64,  label: 'Hay bale' },
  fence:   { w: 70,  h: 78,  label: 'Fence' },
  pumpkin: { w: 84,  h: 52,  label: 'Pumpkin' },
  oven:    { w: 118, h: 132, label: 'Oven' },
  knife:   { w: 46,  h: 96,  label: 'Carving knife', air: true },
};

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    scroll: 0, // total px scrolled, the run's odometer
    obstacles: [],
    pickups: [],
    leaves: [],
    nextSpawnX: 900,
    distance: 0,
    gateX: CFG.goalMetres * CFG.pxPerMetre, // the forest gate, at the end of the run
  };

  // A few drifting leaves so the farm always feels alive, even on the title screen.
  for (let i = 0; i < 26; i++) {
    state.leaves.push({
      x: rng() * CFG.viewW, y: rng() * 420, s: range(rng, 5, 11),
      vy: range(rng, 14, 42), sway: range(rng, 0.6, 1.8), ph: rng() * Math.PI * 2,
      hue: pick(rng, ['#d97b2b', '#c94f2e', '#e8a13a', '#a8542a']),
    });
  }

  function spawnGroup(x) {
    const roll = rng();
    const kind = roll < 0.26 ? 'hay' : roll < 0.48 ? 'fence' : roll < 0.62 ? 'pumpkin'
      : roll < 0.82 ? 'oven' : 'knife';
    const def = OBSTACLES[kind];
    const ob = { kind, x, w: def.w, h: def.h, t: 0, seed: rng() * 10 };
    if (kind === 'knife') ob.swing = range(rng, 0.9, 1.5); // how fast the blade swings
    state.obstacles.push(ob);

    // Corn trails reward a clean jump; a golden feather is the rare prize.
    if (kind !== 'knife' && rng() < 0.7) {
      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        state.pickups.push({
          kind: 'corn', x: x - 30 + i * 44,
          y: CFG.groundY - 150 - (kind === 'oven' ? 60 : 0) - Math.sin(i * 0.9) * 18,
          got: false,
        });
      }
    } else if (rng() < 0.22) {
      state.pickups.push({ kind: 'feather', x: x + 130, y: CFG.groundY - 210, got: false });
    }
  }

  function update(dt, speed) {
    state.scroll += speed * dt;
    state.distance = state.scroll / CFG.pxPerMetre;
    const dx = speed * dt;

    for (const ob of state.obstacles) { ob.x -= dx; ob.t += dt; }
    for (const p of state.pickups) p.x -= dx;
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80);
    state.pickups = state.pickups.filter((p) => p.x > -60 && !p.got);

    // Keep spawning until the forest gate is in sight.
    while (state.nextSpawnX < state.scroll + CFG.viewW + 500 && state.nextSpawnX < state.gateX - 500) {
      spawnGroup(state.nextSpawnX);
      state.nextSpawnX += range(rng, CFG.spawnGapMin, CFG.spawnGapMax) + speed * 0.55;
    }

    for (const leaf of state.leaves) {
      leaf.y += leaf.vy * dt;
      leaf.ph += dt * leaf.sway;
      leaf.x += Math.sin(leaf.ph) * 22 * dt;
      if (leaf.y > CFG.groundY + 30) { leaf.y = -12; leaf.x = rng() * CFG.viewW; }
    }
  }

  return { state, update, spawnGroup };
}
