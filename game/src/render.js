// Ring Runner renderer: chase view over a river valley.
//
// Canvas 2D only and no image assets — sky, snow-capped ridges, patchwork
// fields, the bending river, Runway 09, the gold rings and the aircraft
// are all drawn from code, so the game plays offline from plain files and
// a screenshot is a true render of this exact drawing code. The aircraft
// stays in frame with its instruments lit; altitude, speed and heading
// are on the HUD in every mode.

import { COLORS, KEYS_HELP, MISSION, MISSION_TEXT, VIEW } from './config.js';
import { nextRing } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const FONT = 'system-ui, sans-serif';

function paintSky(ctx, width, horizon) {
  const wash = ctx.createLinearGradient(0, 0, 0, horizon);
  wash.addColorStop(0, COLORS.skyTop);
  wash.addColorStop(0.65, COLORS.skyMid);
  wash.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, horizon + 2);
  // Sun with a soft halo, upper right.
  ctx.fillStyle = 'rgba(255,243,176,0.35)';
  ctx.beginPath(); ctx.arc(width * 0.82, horizon * 0.34, 58, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath(); ctx.arc(width * 0.82, horizon * 0.34, 34, 0, 7); ctx.fill();
}

function paintClouds(ctx, world, width, horizon, time, headingDeg) {
  ctx.fillStyle = COLORS.cloud;
  for (const cloud of world.clouds) {
    const drift = (((cloud.x + (time * cloud.drift) / width - headingDeg / 720) % 1) + 1) % 1;
    const cx = drift * (width + 240) - 120;
    const cy = cloud.y * horizon;
    const s = cloud.scale;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 7);
      ctx.fill();
    }
  }
}

function paintRidges(ctx, width, horizon, distance, lateral) {
  const layers = [
    { color: COLORS.mountainFar, base: 118, step: 300, speed: 0.012 },
    { color: COLORS.mountainNear, base: 82, step: 230, speed: 0.03 },
  ];
  for (const layer of layers) {
    const shift = (distance * layer.speed + lateral * 0.08) % layer.step;
    for (let i = -1; i < width / layer.step + 2; i += 1) {
      const x = i * layer.step - shift;
      const peak = layer.base + ((i * 37) % 3) * 26;
      const apexX = x + layer.step * 0.42;
      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.moveTo(x, horizon + 2);
      ctx.lineTo(apexX, horizon - peak);
      ctx.lineTo(x + layer.step, horizon + 2);
      ctx.closePath();
      ctx.fill();
      // Snow cap hugging the apex.
      ctx.fillStyle = COLORS.snow;
      ctx.beginPath();
      ctx.moveTo(apexX - 20, horizon - peak + 30);
      ctx.lineTo(apexX, horizon - peak);
      ctx.lineTo(apexX + 20, horizon - peak + 30);
      ctx.lineTo(apexX + 7, horizon - peak + 20);
      ctx.lineTo(apexX, horizon - peak + 28);
      ctx.lineTo(apexX - 8, horizon - peak + 19);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function paintValley(ctx, width, height, horizon, plane) {
  const ground = ctx.createLinearGradient(0, horizon, 0, height);
  ground.addColorStop(0, COLORS.fieldB);
  ground.addColorStop(1, COLORS.fieldA);
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, width, height - horizon);

  // Field bands sweeping toward the camera sell speed and height.
  const palette = [COLORS.fieldC, COLORS.plough, COLORS.fieldA, COLORS.fieldB];
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 16; i += 1) {
    const phase = (i / 16 + plane.distance * 0.00045) % 1;
    const y = horizon + phase * phase * (height - horizon);
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(0, y, width, 3 + phase * 34);
  }
  ctx.globalAlpha = 1;

  // The river: pale bank first, water over it, bending with distance
  // travelled and sliding against lateral offset.
  ctx.lineCap = 'round';
  for (const [lineWidth, style] of [[46, COLORS.riverBank], [30, COLORS.river]]) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = style;
    ctx.beginPath();
    for (let step = 0; step <= 24; step += 1) {
      const t = step / 24;
      const y = horizon + t * t * (height - horizon);
      const x = width * 0.30
        + Math.sin(plane.distance * 0.0016 + t * 4.2) * 150 * t
        - plane.lateral * 0.35 * t;
      if (step === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function paintRunway(ctx, width, height, horizon, plane, world) {
  const ahead = world.runwayDistance - plane.distance;
  const closeness = clamp(1 - ahead / 6500, 0.12, 1);
  const centre = width / 2 - plane.lateral * 0.55 * closeness;
  const farHalf = 14 + closeness * 30;
  const nearHalf = 60 + closeness * 190;
  ctx.fillStyle = COLORS.runway;
  ctx.beginPath();
  ctx.moveTo(centre - farHalf, horizon + 6);
  ctx.lineTo(centre + farHalf, horizon + 6);
  ctx.lineTo(centre + nearHalf, height);
  ctx.lineTo(centre - nearHalf, height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.threshold;
  ctx.fillRect(centre - farHalf, horizon + 6, farHalf * 2, 5);
  ctx.strokeStyle = COLORS.runwayMark;
  ctx.lineWidth = 4 + closeness * 4;
  ctx.setLineDash([30, 26]);
  ctx.beginPath();
  ctx.moveTo(centre, horizon + 12);
  ctx.lineTo(centre, height);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('RUNWAY 09', centre, horizon + 30);
}

function paintRings(ctx, width, horizon, plane, world) {
  // Far rings first so nearer ones overlap them.
  const ordered = [...world.rings].sort((a, b) => b.distance - a.distance);
  for (const ring of ordered) {
    const ahead = ring.distance - plane.distance;
    if (ahead < -80 || ahead > 5200) continue;
    const scale = 2600 / Math.max(ahead, 140);
    const x = width / 2 + (ring.offsetX - plane.lateral) * scale * 0.42;
    const y = horizon - 120
      + (ring.offsetY - (plane.altitudeFt - 1250) * 0.55) * scale * 0.30;
    const radius = clamp(MISSION.ringRadius * scale * 0.16, 9, 150);
    ctx.strokeStyle = ring.state === 'done'
      ? COLORS.ringDone
      : ring.state === 'next' ? COLORS.ringNext : COLORS.ringFar;
    ctx.lineWidth = clamp(3 + scale * 2.2, 3, 15);
    ctx.beginPath(); ctx.arc(x, y, radius, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, radius * 0.86, 0, 7); ctx.stroke();
    if (ring.state === 'next') {
      ctx.fillStyle = COLORS.ringNext;
      ctx.font = `bold 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`RING ${ring.index + 1}`, x, y - radius - 12);
    }
  }
}

function paintAircraft(ctx, width, height, plane, time) {
  const bob = Math.sin(time * 2.1) * 4;
  ctx.save();
  ctx.translate(width / 2, height * 0.72 + bob);
  ctx.rotate(plane.roll * 0.55);
  ctx.scale(1, 1 - Math.abs(plane.pitch) * 0.18);

  // Main wing, then its red tips and navigation lights.
  ctx.fillStyle = COLORS.wing;
  ctx.beginPath();
  ctx.moveTo(-215, 34); ctx.lineTo(-52, 8); ctx.lineTo(52, 8); ctx.lineTo(215, 34);
  ctx.lineTo(205, 56); ctx.lineTo(-205, 56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.wingTip;
  ctx.fillRect(-215, 30, 34, 24);
  ctx.fillRect(181, 30, 34, 24);
  ctx.fillStyle = COLORS.hudBad;
  ctx.beginPath(); ctx.arc(-198, 42, 6, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.hudGood;
  ctx.beginPath(); ctx.arc(198, 42, 6, 0, 7); ctx.fill();

  // Tailplane behind the fuselage.
  ctx.fillStyle = COLORS.tail;
  ctx.beginPath();
  ctx.moveTo(-78, 74); ctx.lineTo(78, 74); ctx.lineTo(62, 92); ctx.lineTo(-62, 92);
  ctx.closePath(); ctx.fill();

  // Fuselage tapering to the nose, canopy and glass highlight on top.
  ctx.fillStyle = COLORS.fuselage;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(30, -30, 27, 58);
  ctx.lineTo(16, 92); ctx.lineTo(-16, 92); ctx.lineTo(-27, 58);
  ctx.quadraticCurveTo(-30, -30, 0, -96);
  ctx.fill();
  ctx.fillStyle = COLORS.canopy;
  ctx.beginPath(); ctx.ellipse(0, -34, 19, 40, 0, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.canopyGlass;
  ctx.beginPath(); ctx.ellipse(-5, -48, 9, 22, -0.25, 0, 7); ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('RR-1', 0, 42);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function gauge(ctx, x, y, w, fraction, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(fraction, 0, 1), 9);
}

function paintHud(ctx, width, plane, world) {
  // Left: the three numbers a pilot flies by, plus rings, score, clock.
  panel(ctx, 16, 16, 238, 158);
  ctx.textAlign = 'left';
  const readouts = [
    [`ALT ${Math.round(plane.altitudeFt)} ft`, 48],
    [`SPD ${Math.round(plane.speedKt)} kt`, 78],
    [`HDG ${String(Math.round(plane.headingDeg)).padStart(3, '0')}°`, 108],
  ];
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `bold 21px ${FONT}`;
  for (const [text, y] of readouts) ctx.fillText(text, 32, y);
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = COLORS.ringNext;
  ctx.fillText(
    `RINGS ${plane.ringsDone}/${MISSION.ringCount}   SCORE ${plane.score}`, 32, 140,
  );
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`TIME ${Math.ceil(plane.timeLeft)}s`, 32, 164);

  // Right: lit instruments — engine/nav/gear, throttle, fuel, hull.
  panel(ctx, width - 254, 16, 238, 158);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('INSTRUMENTS', width - 238, 44);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = plane.stalled ? COLORS.hudBad : COLORS.hudGood;
  ctx.fillText(
    plane.stalled ? '● STALL — nose down, add power' : '● ENGINE  ● NAV  ● GEAR',
    width - 238, 70,
  );
  const gauges = [
    [`THR ${Math.round(plane.throttle * 100)}%`, plane.throttle, COLORS.hudEdge],
    ['FUEL', plane.fuel / 100, plane.fuel < 25 ? COLORS.hudBad : COLORS.hudGood],
    ['HULL', plane.hull / 100, plane.hull < 40 ? COLORS.hudWarn : COLORS.hudGood],
  ];
  ctx.fillStyle = COLORS.hudText;
  gauges.forEach(([label, fraction, color], row) => {
    const labelY = 96 + row * 26;
    ctx.fillText(label, width - 238, labelY);
    gauge(ctx, width - 178, labelY - 8, 140, fraction, color);
  });

  // Centre banner carries the current instruction; keys along the foot.
  void nextRing(world);
  panel(ctx, width / 2 - 330, 16, 660, 44);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(plane.message, width / 2, 45);
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = 'rgba(234,246,255,0.92)';
  ctx.fillText(KEYS_HELP, width / 2, VIEW.height - 14);
}

export function drawScene(ctx, plane, world, time, mode) {
  const { width, height } = VIEW;
  const horizon = height * VIEW.horizon + plane.pitch * 150;
  paintSky(ctx, width, horizon);
  paintClouds(ctx, world, width, horizon, time, plane.headingDeg);
  paintRidges(ctx, width, horizon, plane.distance, plane.lateral);
  paintValley(ctx, width, height, horizon, plane);
  paintRunway(ctx, width, height, horizon, plane, world);
  paintRings(ctx, width, horizon, plane, world);
  paintAircraft(ctx, width, height, plane, time);
  paintHud(ctx, width, plane, world);

  if (mode === 'title') {
    panel(ctx, width / 2 - 360, height * 0.30, 720, 238);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.ringNext;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText('RING RUNNER', width / 2, height * 0.30 + 70);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = `19px ${FONT}`;
    MISSION_TEXT.forEach((line, i) => {
      ctx.fillText(line, width / 2, height * 0.30 + 112 + i * 30);
    });
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillStyle = COLORS.hudGood;
    ctx.fillText('Click or press Enter to fly', width / 2, height * 0.30 + 216);
  }

  if (mode === 'end') {
    const top = height * 0.34;
    panel(ctx, width / 2 - 330, top, 660, 170);
    ctx.textAlign = 'center';
    const lines = [
      [plane.landed ? 'SORTIE COMPLETE' : 'SORTIE OVER', 42,
        plane.landed ? COLORS.hudGood : COLORS.ringNext, 62],
      [plane.message, 20, COLORS.hudText, 104],
      ['Press R to fly again', 19, COLORS.hudText, 142],
    ];
    for (const [text, size, color, dy] of lines) {
      ctx.font = `bold ${size}px ${FONT}`;
      ctx.fillStyle = color;
      ctx.fillText(text, width / 2, top + dy);
    }
  }
}
