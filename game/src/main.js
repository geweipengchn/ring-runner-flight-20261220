// Ring Runner shell: wires input, simulation and renderer together.
//
// Modes are title, flying and end. The simulation advances in fixed
// 1/60-second steps whatever the display refresh rate, so handling feels
// identical everywhere. A ?shot=start|play|end address poses the
// aircraft deterministically and draws one frame: screenshots are real
// renders of this code through the real step function, never mock-ups.

import { createInput } from './input.js';
import { drawScene } from './render.js';
import { createPlane, createWorld, stepFlight } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const STEP = 1 / 60;

let world = createWorld(seed);
let plane = createPlane();
let mode = shot === 'play' || shot === 'end' ? 'flying' : 'title';
let clock = 0;
let lastStamp = performance.now();
let carry = 0;

function poseForShot(name) {
  if (name === 'play') {
    // Banked toward ring 3 over the river, two rings already threaded.
    Object.assign(plane, {
      distance: 2350, lateral: -120, altitudeFt: 1380, speedKt: 228,
      headingDeg: 104, roll: 0.42, pitch: 0.12, throttle: 0.78,
      fuel: 76, ringsDone: 2, score: 500,
      message: 'Ring 3 ahead — bank left, hold 228 kt',
    });
    world.rings[0].state = 'done';
    world.rings[1].state = 'done';
    world.rings[2].state = 'next';
    const hold = { pitch: 0, roll: 0.4, throttleDelta: 0, boost: false };
    for (let i = 0; i < 90; i += 1) stepFlight(plane, world, hold, STEP);
    plane.roll = 0.42;
    plane.message = 'Ring 3 ahead — bank left, hold speed';
  } else if (name === 'end') {
    Object.assign(plane, {
      distance: world.runwayDistance - 900, lateral: 12, altitudeFt: 420,
      speedKt: 132, headingDeg: 90, roll: 0.05, pitch: -0.08,
      throttle: 0.3, fuel: 41, hull: 100, ringsDone: 8, score: 2000,
      timeLeft: 47, landed: true, finished: true,
      message: 'Touchdown! 8/8 rings · score 2477',
    });
    for (const ring of world.rings) ring.state = 'done';
    mode = 'end';
  } else if (name === 'start') {
    plane.distance = 500;
    plane.altitudeFt = 1250;
    plane.speedKt = 185;
    plane.message = 'Thread ring 1 — follow the gold ring ahead';
    mode = 'title';
  }
}

function restart() {
  world = createWorld(seed);
  plane = createPlane();
  mode = 'flying';
  clock = 0;
  carry = 0;
}

function frame(stamp) {
  const elapsed = Math.min(0.1, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  clock += elapsed;
  if (input.takeRestart()) restart();
  if (mode === 'title' && input.takeStart()) mode = 'flying';
  if (mode === 'flying' && !shot) {
    carry += elapsed;
    while (carry >= STEP) {
      stepFlight(plane, world, input.intent(), STEP);
      carry -= STEP;
      if (plane.finished) { mode = 'end'; break; }
    }
  }
  drawScene(ctx, plane, world, clock, mode);
  requestAnimationFrame(frame);
}

if (shot) poseForShot(shot);
drawScene(ctx, plane, world, 1.25, mode);
if (!shot) requestAnimationFrame(frame);
