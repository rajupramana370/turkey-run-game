// Turkey Run — shared tuning. One place for every number the game balances on,
// so the runner, the farmer and the obstacles all agree about the world.
export const CFG = {
  viewW: 1280,
  viewH: 720,
  groundY: 620, // top of the dirt track
  gravity: 2400,
  jumpVel: 860,
  doubleJumpVel: 780,
  turkeyX: 250, // the turkey stays here; the world scrolls past it
  baseSpeed: 330, // px per second at the start of a run
  maxSpeed: 640,
  speedRamp: 0.22, // extra px/s per metre travelled
  goalMetres: 1000, // reach the forest gate and you are free
  pxPerMetre: 40,
  lives: 3,
  stumbleInvuln: 1.4, // seconds of flashing safety after a hit
  farmerStartGap: 170, // px behind the turkey when a run begins
  farmerCloseOnHit: 62, // px the farmer gains on every stumble
  farmerDriftBack: 9, // px/s the gap reopens while you run clean
  spawnGapMin: 340, // px between obstacle groups
  spawnGapMax: 620,
  cornScore: 10,
  featherScore: 50,
};
