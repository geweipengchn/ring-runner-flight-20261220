// Ring Runner shared constants.
// Everything tunable lives here so the flight model, the renderer and the
// HUD can never drift apart: one altitude, one ring count, one palette.

export const VIEW = { width: 1280, height: 720, horizon: 0.52 };

// Aircraft envelope. Speeds in knots, altitude in feet, angles in radians
// except heading, which the HUD shows in degrees.
export const PLANE = {
  startAltitudeFt: 1250,
  startSpeedKt: 185,
  minSpeedKt: 92,        // slower than this (plus a margin) and she stalls
  maxSpeedKt: 340,
  boostSpeedKt: 395,
  cruiseThrottle: 0.55,
  pitchRate: 0.85,
  rollRate: 1.9,
  maxPitch: 0.62,
  maxRoll: 1.05,
  turnPerRoll: 26,       // heading degrees per second at full bank
  climbPerPitch: 46,     // feet per second at full pitch, cruise speed
  stallSinkFt: 55,
  groundFt: 40,
};

// One sortie: eight rings down the valley, then Runway 09.
export const MISSION = {
  ringCount: 8,
  ringSpacing: 720,
  ringRadius: 120,
  ringPassWindow: 150,   // how far off centre still counts as through
  fuelStart: 100,
  fuelBurnCruise: 0.55,  // percent per second, scaled by throttle
  fuelBurnBoost: 2.4,
  hullStart: 100,
  hardLandingSink: 38,   // ft/s of sink that starts bending metal
  scorePerRing: 250,
  scorePerSecondLeft: 4,
  timeLimitSec: 150,
};

export const WORLD = {
  mountainCount: 9,
  fieldRows: 16,
  treeCount: 90,
  cloudCount: 14,
  riverBend: 0.0016,
  runwayLength: 2600,
  runwayHalfWidth: 90,
};

export const COLORS = {
  skyTop: '#4fa8e8', skyMid: '#8fd0f7', skyLow: '#e3f4ff',
  sun: '#fff3b0', cloud: 'rgba(255,255,255,0.92)',
  mountainFar: '#6d8ca8', mountainNear: '#4c6b84', snow: '#f4fbff',
  fieldA: '#4d8f4a', fieldB: '#67a653', fieldC: '#8fbf5f', plough: '#8a6b48',
  river: '#3d9bd6', riverBank: '#cfe8c9',
  runway: '#2e3438', runwayMark: '#ffffff', threshold: '#ffd740',
  ringNext: '#ffd740', ringDone: '#69f0ae', ringFar: 'rgba(255,215,64,0.55)',
  fuselage: '#e4572e', wing: '#f2f5f7', wingTip: '#c63d17',
  canopy: '#17384f', canopyGlass: '#7fd4ff', tail: '#b71c1c',
  hudPanel: 'rgba(4,26,46,0.62)', hudEdge: '#4fc3f7', hudText: '#eaf6ff',
  hudGood: '#69f0ae', hudWarn: '#ffd740', hudBad: '#ff6b5e',
};

export const KEYS_HELP =
  'W/S pitch · A/D bank · Shift throttle up · Ctrl throttle down · Space boost · mouse steers · R restart';

export const MISSION_TEXT = [
  'Fly the valley course: thread all 8 glowing rings in order.',
  'Watch fuel and hull — boost burns fast, hard landings bite.',
  'Finish by lining up on the runway ahead and touching down gently.',
];
