// Turkey Run — every pixel the player sees, drawn with canvas shapes only:
// no image files, no network, the whole farm is code. The renderer never
// owns game state; it is handed a snapshot and paints it.
import { CFG } from './config.js';
import { OBSTACLES } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.viewH);
  g.addColorStop(0, '#3d1e4d');
  g.addColorStop(0.42, '#b34a2e');
  g.addColorStop(0.62, '#e8833a');
  g.addColorStop(0.78, '#f7c873');
  g.addColorStop(1, '#2a1608');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);

  // Low autumn sun with a soft halo.
  const sunX = 1010, sunY = 300;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 236, 170, 0.85)');
  halo.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9a8';
  ellipse(ctx, sunX, sunY, 52, 52);

  // Slow clouds, tinted by the sunset.
  ctx.fillStyle = 'rgba(255, 205, 150, 0.5)';
  for (const [cx, cy, s] of [[220, 120, 1], [640, 80, 0.7], [980, 150, 0.85]]) {
    const drift = (t * 6) % 1400;
    const x = ((cx + drift) % 1400) - 60;
    ellipse(ctx, x, cy, 70 * s, 20 * s);
    ellipse(ctx, x + 48 * s, cy + 8, 52 * s, 16 * s);
    ellipse(ctx, x - 52 * s, cy + 9, 46 * s, 14 * s);
  }
}

function drawFarm(ctx, scroll, t) {
  // Distant tree line and the old red barn, parallaxed at half speed.
  const far = scroll * 0.35;
  ctx.fillStyle = '#4a2c1c';
  for (let i = 0; i < 14; i++) {
    const x = ((i * 173 - far) % 1400 + 1400) % 1400 - 60;
    const h = 90 + (i % 3) * 26;
    ctx.beginPath();
    ctx.moveTo(x, 470); ctx.lineTo(x + 26, 470 - h); ctx.lineTo(x + 52, 470);
    ctx.closePath(); ctx.fill();
    ellipse(ctx, x + 26, 470 - h - 8, 34, 26);
  }
  // Barn with a gambrel roof, sitting on the horizon.
  const bx = 880 - ((far * 0.6) % 1500);
  ctx.fillStyle = '#7e2f22';
  ctx.fillRect(bx, 380, 190, 110);
  ctx.fillStyle = '#5d2018';
  ctx.beginPath();
  ctx.moveTo(bx - 8, 382); ctx.lineTo(bx + 40, 330); ctx.lineTo(bx + 150, 330); ctx.lineTo(bx + 198, 382);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  ctx.fillRect(bx + 78, 420, 34, 70);
  ctx.strokeStyle = '#f7e8c8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx + 78, 455); ctx.lineTo(bx + 112, 455); ctx.moveTo(bx + 95, 420); ctx.lineTo(bx + 95, 490); ctx.stroke();

  // Fence posts marching past at full speed.
  ctx.fillStyle = '#6b4423';
  const off = scroll % 120;
  for (let x = -off; x < CFG.viewW + 120; x += 120) {
    ctx.fillRect(x, 500, 10, 66);
    ctx.fillRect(x + 56, 500, 10, 66);
  }
  ctx.fillStyle = '#7d5230';
  ctx.fillRect(0, 512, CFG.viewW, 8);
  ctx.fillRect(0, 540, CFG.viewW, 8);

  // Ground: grass strip, then the dirt track the turkey runs on.
  ctx.fillStyle = '#7a9a3d';
  ctx.fillRect(0, CFG.groundY - 26, CFG.viewW, 26);
  ctx.fillStyle = '#5c7a2e';
  for (let x = -((scroll * 1.4) % 46); x < CFG.viewW; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, CFG.groundY - 26); ctx.lineTo(x + 8, CFG.groundY - 40); ctx.lineTo(x + 16, CFG.groundY - 26); ctx.closePath(); ctx.fill();
  }
  const dirt = ctx.createLinearGradient(0, CFG.groundY, 0, CFG.viewH);
  dirt.addColorStop(0, '#a9764a');
  dirt.addColorStop(1, '#7c4f2a');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, CFG.groundY, CFG.viewW, CFG.viewH - CFG.groundY);
  ctx.fillStyle = 'rgba(60, 35, 15, 0.35)';
  for (let i = 0; i < 24; i++) {
    const x = ((i * 197 - scroll * 1.6) % 1400 + 1400) % 1400 - 60;
    ellipse(ctx, x, CFG.groundY + 18 + (i % 4) * 20, 26 + (i % 3) * 10, 5);
  }
}

function drawLeaves(ctx, leaves) {
  for (const leaf of leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(Math.sin(leaf.ph) * 0.9);
    ctx.fillStyle = leaf.hue;
    ellipse(ctx, 0, 0, leaf.s, leaf.s * 0.55);
    ctx.restore();
  }
}

// The turkey: a plump brown bird with a fanned tail, red wattle and a beak
// that means business. Legs pump while running, wings flap on a jump, and
// the whole bird squashes flat when it ducks under the knife.
export function drawTurkey(ctx, x, groundY, opts) {
  const { runPhase = 0, vy = 0, duck = false, flash = false, dead = false } = opts;
  const onGround = Math.abs(vy) < 1;
  const legSwing = onGround ? Math.sin(runPhase * 14) * 10 : 6;
  const bob = onGround ? Math.abs(Math.sin(runPhase * 14)) * 3 : 0;
  const squash = duck ? 0.62 : 1;
  const stretch = duck ? 1.18 : (onGround ? 1 : 1.08);

  ctx.save();
  ctx.translate(x, groundY - bob);
  if (flash && Math.floor(runPhase * 20) % 2 === 0) ctx.globalAlpha = 0.35;
  if (dead) ctx.rotate(-1.35);
  ctx.scale(stretch, squash);

  // Tail fan.
  ctx.fillStyle = '#5a3a1e';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-34, -52);
    ctx.rotate(i * 0.34);
    ctx.beginPath();
    ctx.ellipse(0, -26, 13, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#8a5a2a' : '#5a3a1e';
    ctx.restore();
  }
  ctx.fillStyle = '#8a5a2a';
  ctx.beginPath(); ctx.ellipse(-30, -66, 9, 20, -0.4, 0, Math.PI * 2); ctx.fill();

  // Legs.
  ctx.strokeStyle = '#e8a13a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -16); ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -16); ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, 0, -46, 42, 34);
  ctx.fillStyle = '#96602e';
  ellipse(ctx, 4, -52, 30, 24);

  // Wing: tucked while running, spread while airborne.
  ctx.fillStyle = '#5a3416';
  ctx.save();
  ctx.translate(-2, -48);
  ctx.rotate(onGround ? -0.25 : -0.9 + Math.sin(runPhase * 18) * 0.2);
  ctx.beginPath(); ctx.ellipse(-8, 0, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Head, beak, wattle, eye.
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, 34, -84, 17, 15);
  ctx.fillStyle = '#f2a007';
  ctx.beginPath(); ctx.moveTo(48, -88); ctx.lineTo(66, -82); ctx.lineTo(48, -78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.ellipse(40, -70, 6, 10, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ellipse(ctx, 30, -98, 7, 5);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 38, -88, 5, 5);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 39, -88, 2.5, 2.5);

  ctx.restore();
}

// The farmer: straw hat, red shirt, blue overalls, and a very determined run.
export function drawFarmer(ctx, x, groundY, runPhase) {
  const swing = Math.sin(runPhase * 14) * 12;
  const bob = Math.abs(Math.sin(runPhase * 14)) * 3;
  ctx.save();
  ctx.translate(x, groundY - bob);

  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52); ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -52); ctx.lineTo(8 - swing, 0);
  ctx.stroke();

  // Overalls.
  ctx.fillStyle = '#2f5d8a';
  rr(ctx, -20, -96, 40, 48, 8); ctx.fill();
  ctx.fillRect(-14, -116, 10, 24);
  ctx.fillRect(6, -116, 10, 24);
  // Shirt + arms pumping.
  ctx.fillStyle = '#b03a2e';
  rr(ctx, -24, -118, 48, 30, 10); ctx.fill();
  ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-20, -112); ctx.lineTo(-38, -92 - swing * 0.5);
  ctx.moveTo(20, -112); ctx.lineTo(38, -92 + swing * 0.5);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -132, 16, 16);
  ctx.fillStyle = '#8a5a2a';
  ctx.beginPath(); ctx.moveTo(-12, -142); ctx.lineTo(12, -142); ctx.lineTo(9, -156); ctx.lineTo(-9, -156); ctx.closePath(); ctx.fill();
  ellipse(ctx, 0, -142, 26, 6);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 6, -134, 2.5, 2.5);
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(2, -124); ctx.lineTo(12, -122); ctx.stroke();
  ctx.restore();
}

function drawObstacle(ctx, ob, groundY) {
  const x = ob.x, top = groundY - ob.h;
  if (ob.kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    rr(ctx, x, top, ob.w, ob.h, 14); ctx.fill();
    ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, top + 14); ctx.lineTo(x + ob.w - 8, top + 14);
    ctx.moveTo(x + 8, top + 32); ctx.lineTo(x + ob.w - 8, top + 32);
    ctx.moveTo(x + 8, top + 50); ctx.lineTo(x + ob.w - 8, top + 50);
    ctx.stroke();
    ctx.fillStyle = '#8a6d1f';
    ellipse(ctx, x + 14, top + 8, 20, 5);
  } else if (ob.kind === 'fence') {
    ctx.fillStyle = '#7d5230';
    ctx.fillRect(x, top, 9, ob.h);
    ctx.fillRect(x + ob.w - 9, top, 9, ob.h);
    ctx.fillRect(x, top + 10, ob.w, 9);
    ctx.fillRect(x, top + 38, ob.w, 9);
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 5, top - 10); ctx.lineTo(x + 9, top); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + ob.w - 9, top); ctx.lineTo(x + ob.w - 4, top - 10); ctx.lineTo(x + ob.w, top); ctx.closePath(); ctx.fill();
  } else if (ob.kind === 'pumpkin') {
    ctx.fillStyle = '#d96a1e';
    ellipse(ctx, x + ob.w / 2, top + 30, 42, 26);
    ctx.fillStyle = '#c2570f';
    ellipse(ctx, x + ob.w / 2 - 14, top + 30, 12, 24);
    ellipse(ctx, x + ob.w / 2 + 14, top + 30, 12, 24);
    ctx.fillStyle = '#5c7a2e';
    ctx.fillRect(x + ob.w / 2 - 4, top - 6, 8, 12);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, x + ob.w / 2 - 12, top + 24, 4, 6);
    ellipse(ctx, x + ob.w / 2 + 12, top + 24, 4, 6);
    ctx.beginPath(); ctx.moveTo(x + ob.w / 2 - 10, top + 38); ctx.lineTo(x + ob.w / 2 + 10, top + 38); ctx.stroke();
  } else if (ob.kind === 'oven') {
    // A squat iron oven, door glowing, chimney smoking — the thing the
    // turkey is running from, so it gets the hottest light in the scene.
    const glow = ctx.createRadialGradient(x + ob.w / 2, top + 70, 6, x + ob.w / 2, top + 70, 130);
    glow.addColorStop(0, 'rgba(255, 140, 40, 0.5)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 80, top - 40, ob.w + 160, ob.h + 90);
    ctx.fillStyle = '#3a3a3f';
    rr(ctx, x, top, ob.w, ob.h, 10); ctx.fill();
    ctx.fillStyle = '#222226';
    ctx.fillRect(x + 12, top - 26, 20, 30);
    ctx.fillStyle = 'rgba(120, 120, 125, 0.5)';
    ellipse(ctx, x + 22, top - 30, 16 + Math.sin(ob.t * 6) * 4, 8);
    ellipse(ctx, x + 22, top - 46, 12 + Math.sin(ob.t * 5 + 1) * 3, 6);
    const fire = ctx.createLinearGradient(0, top + 60, 0, top + 120);
    fire.addColorStop(0, '#ffd23e');
    fire.addColorStop(0.6, '#ff7b1c');
    fire.addColorStop(1, '#d63c0e');
    ctx.fillStyle = fire;
    rr(ctx, x + 22, top + 62, ob.w - 44, 56, 8); ctx.fill();
    ctx.strokeStyle = '#151517'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 22, top + 62); ctx.lineTo(x + 22, top + 118); ctx.moveTo(x + ob.w - 22, top + 62); ctx.lineTo(x + ob.w - 22, top + 118); ctx.stroke();
    ctx.fillStyle = '#c8c8ce';
    ctx.beginPath(); ctx.arc(x + ob.w - 18, top + 16, 5, 0, Math.PI * 2); ctx.fill();
  } else if (ob.kind === 'knife') {
    // The carving knife hangs from a butcher's hook and swings — duck under it.
    const swing = Math.sin(ob.t * (ob.swing || 1.2) + ob.seed) * 0.35;
    const pivotX = x + ob.w / 2, pivotY = CFG.groundY - 240;
    ctx.strokeStyle = '#8a8a92'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(pivotX, pivotY - 26); ctx.lineTo(pivotX, pivotY); ctx.stroke();
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(swing);
    ctx.fillStyle = '#5a3416';
    ctx.fillRect(-7, 0, 14, 52);
    const blade = ctx.createLinearGradient(0, 52, 0, 168);
    blade.addColorStop(0, '#e8e8ef');
    blade.addColorStop(1, '#9a9aa5');
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(-11, 52); ctx.lineTo(11, 52); ctx.lineTo(8, 150); ctx.lineTo(0, 168); ctx.lineTo(-8, 150);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5, 58); ctx.lineTo(-2, 150); ctx.stroke();
    ctx.restore();
    // Danger glint on the ground below the blade.
    ctx.fillStyle = 'rgba(214, 60, 14, 0.55)';
    ctx.beginPath(); ctx.moveTo(x - 6, CFG.groundY); ctx.lineTo(x + ob.w + 6, CFG.groundY); ctx.lineTo(x + ob.w - 6, CFG.groundY + 8); ctx.lineTo(x + 6, CFG.groundY + 8); ctx.closePath(); ctx.fill();
  }
}

function drawPickup(ctx, p) {
  const bob = Math.sin(p.x * 0.02) * 4;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) ellipse(ctx, i * 5, j * 5, 2, 2);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(Math.sin(p.x * 0.01) * 0.4);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.ellipse(0, -6, 4, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawGate(ctx, gateScreenX, t) {
  // The forest gate: two pines and a hand-painted sign. Cross it and you live.
  const x = gateScreenX;
  ctx.fillStyle = '#1d4a22';
  for (const [tx, s] of [[x - 40, 1.25], [x + 150, 1.1]]) {
    ctx.beginPath();
    ctx.moveTo(tx - 46 * s, CFG.groundY); ctx.lineTo(tx, CFG.groundY - 230 * s); ctx.lineTo(tx + 46 * s, CFG.groundY);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx - 36 * s, CFG.groundY - 60); ctx.lineTo(tx, CFG.groundY - 260 * s); ctx.lineTo(tx + 36 * s, CFG.groundY - 60);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x, CFG.groundY - 190, 14, 190);
  ctx.fillRect(x + 96, CFG.groundY - 190, 14, 190);
  ctx.fillStyle = '#8a5a2a';
  rr(ctx, x - 18, CFG.groundY - 232, 146, 52, 8); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', x + 55, CFG.groundY - 206);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('FREEDOM →', x + 55, CFG.groundY - 186);
  const glow = 0.5 + Math.sin(t * 3) * 0.2;
  ctx.fillStyle = `rgba(255, 210, 62, ${glow})`;
  ellipse(ctx, x + 55, CFG.groundY - 120, 10, 10);
}

export function drawHUD(ctx, hud) {
  const { score, distance, goal, lives, speed, muted } = hud;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
  rr(ctx, 18, 16, 330, 92, 14); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`SCORE ${score}`, 34, 52);
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`${Math.floor(distance)} m / ${goal} m`, 34, 82);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(`SPEED ${Math.round(speed / 10)} km/h`, 34, 100 - 4);
  // Progress bar to the forest.
  ctx.fillStyle = 'rgba(255, 243, 214, 0.35)';
  rr(ctx, 18, 118, 330, 12, 6); ctx.fill();
  ctx.fillStyle = '#7a9a3d';
  rr(ctx, 18, 118, Math.max(8, 330 * Math.min(1, distance / goal)), 12, 6); ctx.fill();
  // Lives as hearts, top right.
  for (let i = 0; i < 3; i++) {
    const hx = CFG.viewW - 40 - i * 46, hy = 52;
    ctx.fillStyle = i < lives ? '#e63946' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 16, hy - 4, hx - 8, hy - 16, hx, hy - 6);
    ctx.bezierCurveTo(hx + 8, hy - 16, hx + 16, hy - 4, hx, hy + 10);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 243, 214, 0.8)';
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'M — sound off' : 'M — sound on', CFG.viewW - 24, CFG.viewH - 18);
  ctx.restore();
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20, 10, 4, 0.72)';
  rr(ctx, 240, 150, 800, 420, 24); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4;
  rr(ctx, 240, 150, 800, 420, 24); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(title, 640, 250);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '24px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 310 + i * 38));
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Press SPACE to play again', 640, 310 + lines.length * 38 + 34);
}

export function drawTitle(ctx, t, best) {
  ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('TURKEY RUN', 640, 220 + Math.sin(t * 1.4) * 4);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'italic 32px Georgia, serif';
  ctx.fillText('Escape the Thanksgiving table.', 640, 272);
  ctx.font = '24px Georgia, serif';
  ctx.fillText('The farmer is right behind you. Jump the hay, the fences and the oven.', 640, 340);
  ctx.fillText('Duck under the carving knife. Grab corn, reach the forest gate.', 640, 376);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('SPACE / ↑ / TAP — jump (twice for a double jump)', 640, 448);
  ctx.fillText('↓ / S — duck under the knife', 640, 486);
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('— PRESS SPACE TO RUN —', 640, 560);
  }
  if (best > 0) {
    ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Best score so far: ${best}`, 640, 610);
  }
}

export function drawEnd(ctx, kind, score, distance, best) {
  ctx.fillStyle = 'rgba(20, 10, 4, 0.5)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  if (kind === 'caught') {
    panel(ctx, 'CAUGHT!', [
      'The farmer got you. Tonight, you are dinner.',
      `You ran ${Math.floor(distance)} m and scored ${score}.`,
      best > score ? `Best score: ${best}` : 'New best score!',
    ], '#e63946');
  } else {
    panel(ctx, 'ESCAPED!', [
      'You slipped through the forest gate. No dinner tonight!',
      `You ran the full ${Math.floor(distance)} m and scored ${score}.`,
      best > score ? `Best score: ${best}` : 'New best score!',
    ], '#7a9a3d');
  }
}

export function drawScene(ctx, snap) {
  const { scroll, t, leaves, obstacles, pickups, gateX, turkey, farmer, hud, screen } = snap;
  drawSky(ctx, t);
  drawFarm(ctx, scroll, t);
  const gateScreenX = CFG.turkeyX + (gateX - scroll);
  if (gateScreenX > -200 && gateScreenX < CFG.viewW + 200) drawGate(ctx, gateScreenX, t);
  for (const p of pickups) drawPickup(ctx, p);
  for (const ob of obstacles) drawObstacle(ctx, ob, CFG.groundY);
  drawLeaves(ctx, leaves);
  if (farmer.visible) drawFarmer(ctx, farmer.x, CFG.groundY, farmer.phase);
  drawTurkey(ctx, turkey.x, turkey.y, turkey);
  if (hud) drawHUD(ctx, hud);
  if (screen === 'title') drawTitle(ctx, t, snap.best || 0);
  if (screen === 'caught') drawEnd(ctx, 'caught', hud.score, hud.distance, snap.best || 0);
  if (screen === 'escaped') drawEnd(ctx, 'escaped', hud.score, hud.distance, snap.best || 0);
}

export { OBSTACLES };
