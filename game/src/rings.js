// The three moon-phase rings: the puzzle itself.
// Each ring holds eight phase wedges around the moon. One wedge of every
// ring is the full moon; a ring is settled when its full moon rests under
// the moonbeam at the top. Rings turn slowly, snap softly to the nearest
// eighth-turn, and lock with a glow once settled.

import { lullockClamp, lullockWrapAngle } from './calm.js';

export const RING_SEGMENTS = 8;
export const RING_STEP = (Math.PI * 2) / RING_SEGMENTS;
export const RING_RADII = [150, 208, 266];
export const SNAP_TOLERANCE = 0.10;

// One ring: its radius, its current turn, the turn that settles it,
// and whether the moonbeam has caught it yet.
export function lullockMakeRing(radius, settledTurn, startTurn) {
  return {
    radius,
    turn: startTurn,
    settledTurn,
    settled: false,
    // Where the ring is gliding to while it snaps; null while the
    // player's hand is on it.
    glideTo: null,
    glow: 0,
  };
}

// Build the three rings from a random source. Each ring starts turned
// away from its settled position by at least one full step, so every
// session begins with something to turn.
export function lullockMakeRings(random) {
  return RING_RADII.map((radius) => {
    const settledTurn = Math.floor(random() * RING_SEGMENTS) * RING_STEP;
    let startTurn = settledTurn;
    while (Math.abs(lullockWrapAngle(startTurn - settledTurn)) < RING_STEP * 0.9) {
      startTurn = Math.floor(random() * RING_SEGMENTS) * RING_STEP;
    }
    return lullockMakeRing(radius, settledTurn, startTurn);
  });
}

// The wedge a ring shows at the moonbeam (top of the circle).
export function lullockBeamWedge(ring) {
  const atBeam = lullockWrapAngle(-ring.turn);
  const index = Math.round(atBeam / RING_STEP) % RING_SEGMENTS;
  return (index + RING_SEGMENTS) % RING_SEGMENTS;
}

// A ring is aligned when its turn rests on its settled turn.
export function lullockRingAligned(ring) {
  return Math.abs(lullockWrapAngle(ring.turn - ring.settledTurn)) < SNAP_TOLERANCE;
}

// Nudge a ring one step in a direction, gliding gently to the next stop.
// A ring already gliding steps on from where it is heading, so quick
// successive presses queue up instead of re-aiming at the same stop.
export function lullockStepRing(ring, direction) {
  if (ring.settled) return;
  const baseStep = ring.glideTo !== null
    ? ring.glideTo / RING_STEP
    : Math.round(ring.turn / RING_STEP);
  ring.glideTo = (baseStep + direction) * RING_STEP;
}

// Advance the rings one frame: glide toward a snap target, then check
// whether a ring has come to rest under the moonbeam. Returns the rings
// that settled on this frame.
export function lullockAdvanceRings(rings, seconds) {
  const newlySettled = [];
  for (const ring of rings) {
    if (ring.settled) {
      ring.glow = Math.min(1, ring.glow + seconds * 0.8);
      continue;
    }
    if (ring.glideTo !== null) {
      const gap = ring.glideTo - ring.turn;
      ring.turn += gap * Math.min(1, seconds * 6);
      if (Math.abs(gap) < 0.004) {
        ring.turn = ring.glideTo;
        ring.glideTo = null;
      }
    }
    // The moonbeam catches the full moon whenever it passes under it,
    // however the ring got there — a glide, a drag, or a key press.
    // A ring that only glides past its settled turn must still settle.
    if (Math.abs(lullockWrapAngle(ring.turn - ring.settledTurn)) < SNAP_TOLERANCE) {
      ring.turn = ring.settledTurn;
      ring.glideTo = null;
      ring.settled = true;
      ring.glow = 0.2;
      newlySettled.push(ring);
    }
  }
  return newlySettled;
}

// How many rings have settled: the session's whole progress, 0..3.
export function lullockSettledCount(rings) {
  let count = 0;
  for (const ring of rings) if (ring.settled) count += 1;
  return count;
}

// Clamp a drag delta so a ring never spins faster than a slow turn.
export function lullockGentleDelta(delta) {
  return lullockClamp(delta, -0.35, 0.35);
}
