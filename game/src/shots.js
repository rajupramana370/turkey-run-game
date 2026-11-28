// Turkey Run — screenshot staging. ?shot=start|play|caught|escaped&seed=N
// freezes one composed frame of the real game, so the screenshots handed in
// are renders of this code and nothing else. Without ?shot the game plays
// normally; this module then does nothing at all.
import { CFG } from './config.js';

export function stageShot(api) {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return;
  const seed = Number(q.get('seed') || '1') || 1;

  const g = api.newRun(seed);
  const w = g.world.state;
  g.screen = shot === 'start' ? 'title' : shot === 'play' ? 'play' : shot;
  g.t = 4.2; // fixed clock, so clouds, leaves and the title bob never move
  g.runPhase = 2.3;

  if (shot === 'start') {
    // Title screen over the idle farm: the turkey waits, the farmer looms.
    g.farmerGap = 150;
    w.update(0.001, 0);
  } else if (shot === 'play') {
    // Mid-run, 312 m in: the turkey clears a hay bale, the oven glows ahead,
    // the carving knife swings overhead, corn arcs over the jump.
    w.scroll = 312 * CFG.pxPerMetre;
    w.distance = 312;
    g.score = 312 + 40;
    g.scoreBonus = 40;
    g.lives = 2;
    g.farmerGap = 96;
    g.speed = 430;
    g.ty = CFG.groundY - 118;
    g.vy = -260;
    g.jumps = 1;
    w.obstacles.push(
      { kind: 'hay', x: CFG.turkeyX + 150, w: 92, h: 64, t: 1.1, seed: 2 },
      { kind: 'knife', x: CFG.turkeyX + 330, w: 46, h: 96, t: 1.4, seed: 3, swing: 1.2 },
      { kind: 'oven', x: CFG.turkeyX + 560, w: 118, h: 132, t: 0.7, seed: 1 },
      { kind: 'fence', x: CFG.turkeyX + 820, w: 70, h: 78, t: 0.4, seed: 4 },
    );
    for (let i = 0; i < 4; i++) {
      w.pickups.push({ kind: 'corn', x: CFG.turkeyX + 120 + i * 44, y: CFG.groundY - 190 - Math.sin(i * 0.9) * 18, got: false });
    }
    w.pickups.push({ kind: 'feather', x: CFG.turkeyX + 700, y: CFG.groundY - 230, got: false });
  } else if (shot === 'caught') {
    // The end of a run: the farmer has the turkey, three hearts gone.
    w.scroll = 486 * CFG.pxPerMetre;
    w.distance = 486;
    g.score = 486 + 70;
    g.scoreBonus = 70;
    g.lives = 0;
    g.farmerGap = 12;
    g.speed = 0;
  } else if (shot === 'escaped') {
    // Through the forest gate: free, with the score of a full 1000 m run.
    w.scroll = w.gateX;
    w.distance = CFG.goalMetres;
    g.score = 1000 + 180;
    g.scoreBonus = 180;
    g.lives = 3;
    g.farmerGap = 210;
    g.speed = 0;
  }

  api.setGame(g);
  window.__shotStaged = true;
  window.__shotReady = true;
}
