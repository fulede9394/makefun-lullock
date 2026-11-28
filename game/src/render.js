// Rendering: everything the player sees, drawn on one canvas.
// A quiet indigo sky, a soft moon at the centre, three rings of moon
// phases around it, a moonbeam at the top, and — at the end — a circle
// that breathes. Low contrast throughout, and readable as it darkens.

import { lullockCssColour, lullockSkyColours } from './dimming.js';
import { RING_RADII, RING_SEGMENTS, RING_STEP } from './rings.js';
import { lullockBreathNow } from './breathing.js';

const CENTRE_X = 640;
const CENTRE_Y = 400;

// Stars scattered once per session, so the sky never shimmers.
export function lullockMakeStars(random, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 800,
      radius: 0.6 + random() * 1.4,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
}

function drawMoonPhase(context, x, y, radius, phase, colour) {
  // phase 0 is the full moon; larger phases are slimmer crescents.
  context.save();
  context.translate(x, y);
  context.fillStyle = colour;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  if (phase > 0) {
    const bite = radius * (0.35 + phase * 0.13);
    context.globalCompositeOperation = 'destination-out';
    context.beginPath();
    context.arc(bite * 0.7, -bite * 0.25, radius * 0.92, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = 'source-over';
  }
  context.restore();
}

function drawSky(context, colours, stars, time) {
  const sky = context.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, lullockCssColour(colours.top, 1));
  sky.addColorStop(1, lullockCssColour(colours.bottom, 1));
  context.fillStyle = sky;
  context.fillRect(0, 0, 1280, 800);
  for (const star of stars) {
    const shimmer = 0.75 + Math.sin(time * 0.4 + star.twinkle) * 0.25;
    context.fillStyle = `rgba(226, 228, 255, ${colours.starAlpha * shimmer})`;
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawMoon(context, colours, time) {
  const glow = context.createRadialGradient(CENTRE_X, CENTRE_Y, 10, CENTRE_X, CENTRE_Y, 150);
  glow.addColorStop(0, `rgba(246, 238, 205, ${colours.moonGlow})`);
  glow.addColorStop(1, 'rgba(246, 238, 205, 0)');
  context.fillStyle = glow;
  context.fillRect(CENTRE_X - 160, CENTRE_Y - 160, 320, 320);
  context.fillStyle = '#f6eecd';
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y, 62, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = 'rgba(214, 200, 160, 0.5)';
  context.beginPath();
  context.arc(CENTRE_X - 18, CENTRE_Y - 12, 12, 0, Math.PI * 2);
  context.arc(CENTRE_X + 16, CENTRE_Y + 18, 9, 0, Math.PI * 2);
  context.arc(CENTRE_X + 22, CENTRE_Y - 22, 6, 0, Math.PI * 2);
  context.fill();
  // The moon breathes almost imperceptibly, so the scene never feels frozen.
  context.strokeStyle = `rgba(246, 238, 205, ${0.25 + Math.sin(time * 0.3) * 0.08})`;
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y, 70 + Math.sin(time * 0.3) * 2, 0, Math.PI * 2);
  context.stroke();
}

function drawMoonbeam(context, dimLevel) {
  // The beam at the top: the place every full moon must come to rest.
  const beam = context.createLinearGradient(0, 60, 0, 190);
  beam.addColorStop(0, `rgba(255, 244, 200, ${0.75 - dimLevel * 0.3})`);
  beam.addColorStop(1, 'rgba(255, 244, 200, 0)');
  context.fillStyle = beam;
  context.beginPath();
  context.moveTo(CENTRE_X - 14, 62);
  context.lineTo(CENTRE_X + 14, 62);
  context.lineTo(CENTRE_X + 44, 196);
  context.lineTo(CENTRE_X - 44, 196);
  context.closePath();
  context.fill();
  context.fillStyle = 'rgba(255, 244, 200, 0.85)';
  context.beginPath();
  context.arc(CENTRE_X, 52, 7, 0, Math.PI * 2);
  context.fill();
}

function drawRings(context, rings, selectedRing, dimLevel) {
  for (let r = 0; r < rings.length; r += 1) {
    const ring = rings[r];
    const radius = RING_RADII[r];
    const isSelected = r === selectedRing && !ring.settled;
    context.save();
    context.lineWidth = isSelected ? 3 : 1.5;
    context.strokeStyle = ring.settled
      ? `rgba(255, 226, 150, ${0.55 + ring.glow * 0.4})`
      : isSelected
        ? 'rgba(232, 230, 255, 0.75)'
        : 'rgba(232, 230, 255, 0.28)';
    context.beginPath();
    context.arc(CENTRE_X, CENTRE_Y, radius, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(CENTRE_X, CENTRE_Y, radius - 26, 0, Math.PI * 2);
    context.strokeStyle = 'rgba(232, 230, 255, 0.12)';
    context.lineWidth = 1;
    context.stroke();
    // Eight wedges; wedge 0 is the full moon, the rest thin into crescents.
    for (let w = 0; w < RING_SEGMENTS; w += 1) {
      const angle = ring.turn + w * RING_STEP - Math.PI / 2;
      const x = CENTRE_X + Math.cos(angle) * radius;
      const y = CENTRE_Y + Math.sin(angle) * radius;
      const phase = w === 0 ? 0 : Math.min(4, Math.abs(w - 4) + 1);
      const settledGlow = ring.settled ? 0.95 : 0.6 - dimLevel * 0.25;
      drawMoonPhase(context, x, y, w === 0 ? 13 : 9, phase, `rgba(246, 238, 205, ${settledGlow})`);
      if (w === 0) {
        context.strokeStyle = `rgba(255, 226, 150, ${ring.settled ? 0.9 : 0.5})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, y, 17, 0, Math.PI * 2);
        context.stroke();
      }
    }
    context.restore();
  }
}

function drawProgress(context, rings) {
  const settled = rings.filter((ring) => ring.settled).length;
  context.textAlign = 'center';
  context.fillStyle = 'rgba(232, 230, 255, 0.8)';
  context.font = 'italic 21px Georgia, serif';
  context.fillText('Lullock', CENTRE_X, 742);
  for (let i = 0; i < rings.length; i += 1) {
    const x = CENTRE_X - 30 + i * 30;
    context.beginPath();
    context.arc(x, 766, 6, 0, Math.PI * 2);
    context.fillStyle = i < settled ? '#ffe296' : 'rgba(232, 230, 255, 0.3)';
    context.fill();
  }
  context.font = '15px Georgia, serif';
  context.fillStyle = 'rgba(232, 230, 255, 0.55)';
  const hint = settled === 0
    ? 'Turn each ring until its full moon rests in the beam'
    : settled < 3
      ? 'Good — the room is dimming. Keep turning, slowly.'
      : 'All three moons are home. Rest now.';
  context.fillText(hint, CENTRE_X, 34);
}

function drawBreathing(context, breathing, dimLevel) {
  const now = lullockBreathNow(breathing);
  context.fillStyle = 'rgba(10, 13, 34, 0.55)';
  context.fillRect(0, 0, 1280, 800);
  const radius = 90 + now.scale * 130;
  const glow = context.createRadialGradient(CENTRE_X, CENTRE_Y, 10, CENTRE_X, CENTRE_Y, radius + 60);
  glow.addColorStop(0, 'rgba(246, 238, 205, 0.5)');
  glow.addColorStop(1, 'rgba(246, 238, 205, 0)');
  context.fillStyle = glow;
  context.fillRect(CENTRE_X - radius - 80, CENTRE_Y - radius - 80, (radius + 80) * 2, (radius + 80) * 2);
  context.strokeStyle = 'rgba(246, 238, 205, 0.9)';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y, radius, 0, Math.PI * 2);
  context.stroke();
  context.textAlign = 'center';
  context.fillStyle = 'rgba(246, 238, 205, 0.95)';
  context.font = 'italic 34px Georgia, serif';
  context.fillText(now.label, CENTRE_X, CENTRE_Y - radius - 36);
  context.font = '15px Georgia, serif';
  context.fillStyle = 'rgba(232, 230, 255, 0.6)';
  context.fillText(`Breath ${now.cycle} of 4 — let the shoulders drop`, CENTRE_X, CENTRE_Y + radius + 44);
}

function drawGoodnight(context) {
  context.fillStyle = 'rgba(10, 13, 34, 0.72)';
  context.fillRect(0, 0, 1280, 800);
  context.textAlign = 'center';
  context.fillStyle = '#f6eecd';
  context.font = 'italic 44px Georgia, serif';
  context.fillText('Goodnight', CENTRE_X, 372);
  context.font = '18px Georgia, serif';
  context.fillStyle = 'rgba(232, 230, 255, 0.75)';
  context.fillText('The moons are home and the room is dark. Sleep well.', CENTRE_X, 414);
  context.fillText('Press R, or click, to begin again.', CENTRE_X, 448);
}

// Draw one frame of the session.
export function lullockDrawFrame(context, session, time) {
  const colours = lullockSkyColours(session.dimming.level);
  drawSky(context, colours, session.stars, time);
  drawMoon(context, colours, time);
  drawMoonbeam(context, session.dimming.level);
  drawRings(context, session.rings, session.selectedRing, session.dimming.level);
  drawProgress(context, session.rings);
  if (session.phase === 'breathing') drawBreathing(context, session.breathing, session.dimming.level);
  if (session.phase === 'goodnight') drawGoodnight(context);
  // The dimming veil: a final soft darkening laid over everything.
  if (session.dimming.level > 0.01) {
    context.fillStyle = `rgba(8, 10, 28, ${session.dimming.level * 0.35})`;
    context.fillRect(0, 0, 1280, 800);
  }
}
