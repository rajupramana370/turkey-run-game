// Turkey Run — the loop: states, physics, collisions, score, sound.
// The turkey runs on its own; you jump, double-jump and duck. Every stumble
// costs a heart and lets the farmer close in; three stumbles and you are
// dinner. Reach the forest gate at 1000 m and you are free.
import { CFG } from './config.js';
import { makeInput } from './input.js';
import { makeWorld, OBSTACLES } from './world.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CFG.viewW * dpr;
  canvas.height = CFG.viewH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fit();
window.addEventListener('resize', fit);

// Tiny synth: no audio files, every sound is an oscillator. M toggles mute.
let audioCtx = null;
let muted = false;
function beep(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), audioCtx.currentTime + dur);
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  } catch { /* sound is decoration; a silent browser still plays */ }
}
const sfx = {
  jump: () => beep(420, 0.14, 'square', 0.07, 320),
  double: () => beep(560, 0.14, 'square', 0.07, 380),
  corn: () => beep(880, 0.09, 'sine', 0.1, 220),
  feather: () => { beep(660, 0.1, 'sine', 0.1, 200); setTimeout(() => beep(990, 0.16, 'sine', 0.1, 120), 90); },
  hit: () => beep(140, 0.25, 'sawtooth', 0.14, -70),
  gobble: () => { beep(300, 0.09, 'square', 0.08, -80); setTimeout(() => beep(300, 0.09, 'square', 0.08, -80), 110); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'sine', 0.11), i * 130)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.26, 'triangle', 0.1), i * 150)); },
};

const input = makeInput();
let best = 0;
try { best = Number(localStorage.getItem('turkey-run-best') || 0) || 0; } catch { best = 0; }

function newRun(seed) {
  const world = makeWorld(seed);
  return {
    screen: 'title',
    world,
    seed,
    t: 0,
    runPhase: 0,
    // Turkey physics: y is the bird's feet, vy its vertical speed.
    ty: CFG.groundY,
    vy: 0,
    jumps: 0,
    duck: false,
    score: 0,
    scoreBonus: 0, // corn and feathers, added on top of the distance score
    lives: CFG.lives,
    invuln: 0,
    farmerGap: CFG.farmerStartGap,
    speed: CFG.baseSpeed,
    endedAt: 0,
  };
}

let game = newRun(20261129);
let last = performance.now();

function turkeyBox() {
  const h = game.duck ? 62 : 104;
  const w = game.duck ? 96 : 78;
  return { x: CFG.turkeyX - 34, y: game.ty - h, w, h };
}

function obstacleBox(ob) {
  if (ob.kind === 'knife') {
    // The blade hangs in the air: its box floats above the ground.
    const swing = Math.sin(ob.t * (ob.swing || 1.2) + ob.seed) * 0.35;
    const cx = ob.x + ob.w / 2 + Math.sin(swing) * 60;
    return { x: cx - 14, y: CFG.groundY - 240 + 52, w: 28, h: 116 };
  }
  return { x: ob.x, y: CFG.groundY - ob.h, w: ob.w, h: ob.h };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function stumble() {
  if (game.invuln > 0) return;
  game.lives -= 1;
  game.farmerGap -= CFG.farmerCloseOnHit;
  game.invuln = CFG.stumbleInvuln;
  sfx.hit();
  if (game.lives <= 0 || game.farmerGap <= 8) return endRun('caught');
}

function endRun(kind) {
  game.screen = kind;
  game.endedAt = game.t;
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem('turkey-run-best', String(best)); } catch { /* private mode */ }
  }
  statusEl.textContent = kind === 'caught'
    ? `Caught! You ran ${Math.floor(game.world.state.distance)} metres and scored ${game.score}.`
    : `Escaped! You ran the full ${Math.floor(game.world.state.distance)} metres and scored ${game.score}.`;
  if (kind === 'caught') sfx.lose(); else sfx.win();
}

function startRun() {
  const seed = (Math.random() * 1e9) | 0;
  const keepBest = best;
  game = newRun(seed);
  best = keepBest;
  game.screen = 'play';
  statusEl.textContent = 'Run! Jump the obstacles, duck under the knife, reach the forest gate.';
  sfx.gobble();
}

function update(dt) {
  game.t += dt;
  const w = game.world;

  if (game.screen === 'title') {
    // The farm idles behind the title: slow scroll, leaves drifting.
    w.update(dt, 60);
    if (input.consumeJump() || input.consumePressed('Enter')) startRun();
    return;
  }

  if (game.screen === 'caught' || game.screen === 'escaped') {
    w.update(dt, 0);
    if (game.t - game.endedAt > 0.6 && (input.consumeJump() || input.consumePressed('Enter'))) startRun();
    return;
  }

  // --- playing ---
  game.speed = Math.min(CFG.maxSpeed, CFG.baseSpeed + w.state.distance * CFG.speedRamp);
  game.runPhase += dt;
  w.update(dt, game.speed);
  game.invuln = Math.max(0, game.invuln - dt);

  // Jumping: one jump from the ground, one more in the air.
  game.duck = input.duckHeld && game.vy === 0 && game.ty >= CFG.groundY;
  if (input.consumeJump()) {
    if (game.ty >= CFG.groundY && game.vy === 0) {
      game.vy = -CFG.jumpVel; game.jumps = 1; sfx.jump();
    } else if (game.jumps < 2) {
      game.vy = -CFG.doubleJumpVel; game.jumps = 2; sfx.double();
    }
  }
  game.vy += CFG.gravity * dt;
  game.ty += game.vy * dt;
  if (game.ty >= CFG.groundY) {
    game.ty = CFG.groundY;
    game.vy = 0;
    game.jumps = 0;
  }

  // Score ticks up with distance; corn and feathers add their bonus.
  game.score = Math.floor(w.state.distance) + game.scoreBonus;
  const box = turkeyBox();
  for (const p of w.state.pickups) {
    if (!p.got && Math.abs(p.x - (CFG.turkeyX + 6)) < 46 && Math.abs((p.y) - (game.ty - 62)) < 62) {
      p.got = true;
      game.scoreBonus += p.kind === 'corn' ? CFG.cornScore : CFG.featherScore;
      if (p.kind === 'corn') sfx.corn(); else sfx.feather();
    }
  }

  // Obstacle hits: forgiving boxes, so a graze is not a stumble.
  for (const ob of w.state.obstacles) {
    const obBox = obstacleBox(ob);
    const shrink = { x: obBox.x + 8, y: obBox.y + 8, w: obBox.w - 16, h: obBox.h - 12 };
    const tb = { x: box.x + 8, y: box.y + 6, w: box.w - 16, h: box.h - 10 };
    if (overlap(tb, shrink)) { stumble(); break; }
  }
  if (game.screen !== 'play') return;

  // The farmer drifts back while you run clean, and closes in on a stumble.
  game.farmerGap = Math.min(CFG.farmerStartGap + 60, game.farmerGap + CFG.farmerDriftBack * dt);

  // The forest gate: cross it and the turkey lives.
  if (w.state.scroll >= w.state.gateX) endRun('escaped');
}

function snapshot() {
  const w = game.world.state;
  const hud = {
    score: game.score,
    distance: w.distance,
    goal: CFG.goalMetres,
    lives: Math.max(0, game.lives),
    speed: game.speed,
    muted,
  };
  return {
    scroll: w.scroll,
    t: game.t,
    leaves: w.leaves,
    obstacles: w.obstacles,
    pickups: w.pickups,
    gateX: w.gateX,
    turkey: {
      x: CFG.turkeyX, y: game.ty, runPhase: game.runPhase, vy: game.vy,
      duck: game.duck, flash: game.invuln > 0, dead: game.screen === 'caught',
    },
    farmer: {
      visible: game.screen !== 'escaped',
      x: CFG.turkeyX - game.farmerGap,
      phase: game.runPhase,
    },
    hud: game.screen === 'title' ? null : hud,
    screen: game.screen,
    best,
  };
}

// Mute toggle lives outside the jump keys so it never starts a run.
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') { muted = !muted; }
});

// Screenshot staging (shots.js): ?shot=start|play|caught|escaped&seed=N draws one
// fixed frame and stops, so the screenshots are real renders of this code.
import('./shots.js').then((m) => m.stageShot({
  getGame: () => game,
  setGame: (g) => { game = g; },
  newRun, snapshot,
})).catch(() => {});

// Read-only handle for play-testing (automated checks read the state; it
// changes nothing about the game).
window.__turkeyRun = {
  get screen() { return game.screen; },
  get score() { return game.score; },
  get lives() { return game.lives; },
  get distance() { return game.world.state.distance; },
  get farmerGap() { return game.farmerGap; },
};

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!window.__shotStaged) update(dt);
  drawScene(ctx, snapshot());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
