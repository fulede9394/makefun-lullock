// Input: dragging rings with the pointer, and the keyboard for players
// who would rather not use a mouse. Nothing here is fast: a drag turns
// a ring at the pointer's own slow pace, and a key press steps it once.

import { lullockGentleDelta, lullockStepRing, RING_RADII } from './rings.js';

// Which ring, if any, sits under a point on the canvas.
export function lullockRingAtPoint(x, y, centreX, centreY) {
  const dx = x - centreX;
  const dy = y - centreY;
  const distance = Math.hypot(dx, dy);
  let best = -1;
  let bestGap = Infinity;
  for (let i = 0; i < RING_RADII.length; i += 1) {
    const gap = Math.abs(distance - RING_RADII[i]);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return bestGap < 34 ? best : -1;
}

// Wire the canvas and the keyboard to the session. The callbacks keep
// the game logic in main.js; this file only translates gestures.
export function lullockBindInput(canvas, session) {
  const state = {
    dragging: -1,
    lastAngle: 0,
    pointerId: null,
  };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y, angle: Math.atan2(y - session.centreY, x - session.centreX) };
  }

  canvas.addEventListener('pointerdown', (event) => {
    session.onFirstGesture();
    const point = pointerAngle(event);
    const ringIndex = lullockRingAtPoint(point.x, point.y, session.centreX, session.centreY);
    if (ringIndex < 0) return;
    const ring = session.rings[ringIndex];
    if (ring.settled) return;
    state.dragging = ringIndex;
    state.lastAngle = point.angle;
    state.pointerId = event.pointerId;
    session.selectedRing = ringIndex;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (event) => {
    if (state.dragging < 0 || event.pointerId !== state.pointerId) return;
    const point = pointerAngle(event);
    let delta = point.angle - state.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    state.lastAngle = point.angle;
    const ring = session.rings[state.dragging];
    // A ring the moonbeam has just caught stops answering the hand.
    if (ring.settled) {
      state.dragging = -1;
      state.pointerId = null;
      canvas.classList.remove('dragging');
      return;
    }
    ring.turn += lullockGentleDelta(delta);
    ring.glideTo = null;
  });

  function endDrag(event) {
    if (state.dragging < 0 || (event.pointerId !== undefined && event.pointerId !== state.pointerId)) return;
    const ring = session.rings[state.dragging];
    state.dragging = -1;
    state.pointerId = null;
    canvas.classList.remove('dragging');
    session.onRingReleased(ring);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (session.phase !== 'play') return;
    session.onFirstGesture();
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      session.selectedRing = Number(event.key) - 1;
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const ring = session.rings[session.selectedRing];
      if (ring && !ring.settled) lullockStepRing(ring, event.key === 'ArrowRight' ? 1 : -1);
    }
  });
}
