// Ring Runner simulation: the valley course and the flight model.
//
// Pure state plus a fixed-step update. Rendering reads this state and
// never writes it; input arrives as an intent object. Everything is
// deterministic from a seed, so a screenshot pose replays identically.

import { MISSION, PLANE, WORLD } from './config.js';

// Tiny linear congruential generator: same seed, same valley, every load.
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createWorld(seed = 7) {
  const rand = seededRandom(seed);
  const rings = [];
  for (let i = 0; i < MISSION.ringCount; i += 1) {
    rings.push({
      index: i,
      distance: 900 + i * MISSION.ringSpacing,
      offsetX: Math.sin(i * 1.7) * 230 + (rand() - 0.5) * 60,
      offsetY: Math.cos(i * 1.25) * 95,
      state: i === 0 ? 'next' : 'pending', // pending | next | done | missed
    });
  }
  const trees = Array.from({ length: WORLD.treeCount }, () => ({
    side: rand() < 0.5 ? -1 : 1,
    lane: 0.25 + rand() * 0.75,
    phase: rand(),
    size: 0.7 + rand() * 0.9,
  }));
  const clouds = Array.from({ length: WORLD.cloudCount }, () => ({
    x: rand(), y: 0.04 + rand() * 0.3,
    scale: 0.6 + rand() * 1.3, drift: 2 + rand() * 5,
  }));
  const runwayDistance = 900 + MISSION.ringCount * MISSION.ringSpacing + 500;
  return { seed, rings, trees, clouds, runwayDistance };
}

export function createPlane() {
  return {
    altitudeFt: PLANE.startAltitudeFt,
    speedKt: PLANE.startSpeedKt,
    headingDeg: 90,
    pitch: 0,
    roll: 0,
    throttle: PLANE.cruiseThrottle,
    distance: 0,
    lateral: 0,
    fuel: MISSION.fuelStart,
    hull: MISSION.hullStart,
    score: 0,
    ringsDone: 0,
    timeLeft: MISSION.timeLimitSec,
    stalled: false,
    landed: false,
    crashed: false,
    finished: false,
    message: 'Thread ring 1 — follow the gold ring ahead',
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// One fixed step. Returns event names (ring, missed, touchdown, crash,
// finish) so the shell can react without re-deriving what happened.
export function stepFlight(plane, world, intent, dt) {
  const events = [];
  if (plane.finished) return events;
  plane.timeLeft = Math.max(0, plane.timeLeft - dt);

  // Throttle sets a target speed; boost raises it, climbing bleeds it.
  plane.throttle = clamp(plane.throttle + intent.throttleDelta * dt, 0, 1);
  const boosting = intent.boost && plane.fuel > 0;
  const targetSpeed = PLANE.minSpeedKt
    + plane.throttle * (PLANE.maxSpeedKt - PLANE.minSpeedKt)
    + (boosting ? PLANE.boostSpeedKt - PLANE.maxSpeedKt : 0)
    - Math.max(0, plane.pitch) * 38;
  plane.speedKt += clamp(targetSpeed - plane.speedKt, -26 * dt, 20 * dt);
  plane.stalled = plane.speedKt < PLANE.minSpeedKt + 6;

  // Attitude: pitch follows input, roll eases toward the bank and the
  // wings level themselves when the stick is centred. Bank turns her.
  plane.pitch = clamp(
    plane.pitch + intent.pitch * PLANE.pitchRate * dt,
    -PLANE.maxPitch, PLANE.maxPitch,
  );
  plane.roll += clamp(intent.roll * PLANE.maxRoll - plane.roll,
    -PLANE.rollRate * dt, PLANE.rollRate * dt);
  if (intent.roll === 0) plane.roll *= Math.max(0, 1 - 1.6 * dt);
  plane.headingDeg = (plane.headingDeg + plane.roll * PLANE.turnPerRoll * dt + 360) % 360;
  plane.lateral = clamp(plane.lateral + plane.roll * plane.speedKt * 0.55 * dt, -520, 520);

  const climb = plane.pitch * PLANE.climbPerPitch * (plane.speedKt / PLANE.startSpeedKt);
  const sink = plane.stalled ? PLANE.stallSinkFt : 0;
  plane.altitudeFt += (climb - sink) * dt;
  plane.distance += plane.speedKt * 1.15 * dt;

  const burn = intent.boost
    ? MISSION.fuelBurnBoost
    : MISSION.fuelBurnCruise * (0.4 + plane.throttle);
  plane.fuel = clamp(plane.fuel - burn * dt, 0, 100);
  if (plane.fuel <= 0) {
    plane.throttle = 0;
    plane.message = 'Fuel empty — glide to the runway!';
  }

  // Rings are judged as the aircraft crosses their distance, in order.
  for (const ring of world.rings) {
    if (ring.state !== 'next' || plane.distance < ring.distance) continue;
    const sideGap = Math.abs(plane.lateral - ring.offsetX);
    const heightGap = Math.abs((plane.altitudeFt - PLANE.startAltitudeFt) * 0.55 - ring.offsetY);
    if (sideGap < MISSION.ringPassWindow && heightGap < MISSION.ringPassWindow) {
      ring.state = 'done';
      plane.ringsDone += 1;
      plane.score += MISSION.scorePerRing;
      plane.message = `Ring ${ring.index + 1} clean! +${MISSION.scorePerRing}`;
      events.push('ring');
    } else {
      ring.state = 'missed';
      plane.message = `Ring ${ring.index + 1} missed — next ring ahead`;
      events.push('missed');
    }
    const upcoming = world.rings.find((r) => r.state === 'pending');
    if (upcoming) upcoming.state = 'next';
    else plane.message = 'Course complete — line up on the runway and land gently';
  }

  // Ground contact: hard or banked arrivals cost hull, a gentle arrival
  // on the runway after at least one ring ends the sortie, anything
  // else bounces her back into the air with a warning.
  if (plane.altitudeFt <= PLANE.groundFt) {
    plane.altitudeFt = PLANE.groundFt;
    const sinkRate = Math.max(0, sink - climb);
    const onRunway = plane.distance > world.runwayDistance - WORLD.runwayLength
      && Math.abs(plane.lateral) < WORLD.runwayHalfWidth;
    if (sinkRate > MISSION.hardLandingSink || Math.abs(plane.roll) > 0.55) {
      plane.hull = clamp(plane.hull - 45, 0, 100);
      plane.crashed = plane.hull <= 0;
      plane.message = plane.crashed
        ? 'Hull gone — press R to fly again'
        : 'Hard arrival! Hull damaged, climb away';
      events.push('crash');
      if (!plane.crashed) { plane.altitudeFt = 320; plane.pitch = 0.25; }
    } else if (onRunway && plane.ringsDone > 0) {
      plane.landed = true;
      plane.finished = true;
      plane.score += Math.round(
        plane.timeLeft * MISSION.scorePerSecondLeft + plane.fuel * 2 + plane.hull,
      );
      plane.message = `Touchdown! ${plane.ringsDone}/${MISSION.ringCount} rings · score ${plane.score}`;
      events.push('finish');
    } else {
      plane.altitudeFt = 260;
      plane.pitch = 0.3;
      plane.message = onRunway
        ? 'Too early — rings first, then land'
        : 'Off-runway bounce — climb and rejoin the course';
      events.push('touchdown');
    }
  }

  if (plane.timeLeft <= 0 && !plane.finished) {
    plane.finished = true;
    plane.message = `Time! ${plane.ringsDone}/${MISSION.ringCount} rings · score ${plane.score} — R to retry`;
    events.push('finish');
  }
  if (plane.crashed) plane.finished = true;
  return events;
}

export function nextRing(world) {
  return world.rings.find((ring) => ring.state === 'next') || null;
}
