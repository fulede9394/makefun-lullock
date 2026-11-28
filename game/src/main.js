// Lullock's session: wire the rings, the dimming, the sound and the
// breathing cue together, and run the frame loop. Play is one slow
// puzzle; there is no score, no timer and no fail state anywhere here.

import { lullockMakeAudio, lullockAdvanceAudio, lullockPlayChime, lullockStartAudio } from './audio.js';
import { lullockAdvanceBreathing, lullockMakeBreathing } from './breathing.js';
import { lullockAdvanceDimming, lullockMakeDimming } from './dimming.js';
import { lullockBindInput } from './input.js';
import { lullockDrawFrame, lullockMakeStars } from './render.js';
import { lullockAdvanceRings, lullockMakeRings, lullockSettledCount, RING_STEP } from './rings.js';
import { lullockApplyShot } from './shots.js';
import { lullockSeededRandom } from './calm.js';

const canvas = document.getElementById('stage');
const context = canvas.getContext('2d');

// A fresh session. Screenshots replay seed 7; a played session seeds
// from the clock so every night's sky is a little different.
function lullockNewSession(seed) {
  const random = lullockSeededRandom(seed);
  return {
    rings: lullockMakeRings(random),
    stars: lullockMakeStars(random, 130),
    dimming: lullockMakeDimming(),
    audio: lullockMakeAudio(),
    breathing: lullockMakeBreathing(),
    phase: 'play',
    selectedRing: 0,
    centreX: 640,
    centreY: 400,
    settledAt: null,
    onFirstGesture() {
      lullockStartAudio(this.audio);
    },
    onRingReleased(ring) {
      if (ring.settled || ring.glideTo !== null) return;
      // A released ring glides to its nearest eighth-turn.
      const step = Math.round(ring.turn / RING_STEP);
      ring.glideTo = step * RING_STEP;
    },
  };
}

const shot = new URLSearchParams(window.location.search).get('shot');
const seed = shot ? 7 : (Date.now() % 2147483647);
const session = lullockNewSession(seed);
lullockApplyShot(session, window.location.search);
lullockBindInput(canvas, session);

// Begin again from the goodnight screen: R, or a click anywhere.
window.addEventListener('keydown', (event) => {
  if (event.key === 'r' || event.key === 'R') {
    if (session.phase === 'goodnight') Object.assign(session, lullockNewSession(Date.now() % 2147483647));
  }
});
canvas.addEventListener('click', () => {
  if (session.phase === 'goodnight') Object.assign(session, lullockNewSession(Date.now() % 2147483647));
});

let lastTime = performance.now();
function lullockFrame(now) {
  const seconds = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  if (session.phase === 'play') {
    const newlySettled = lullockAdvanceRings(session.rings, seconds);
    for (const ring of newlySettled) lullockPlayChime(session.audio);
    lullockAdvanceDimming(session.dimming, lullockSettledCount(session.rings), seconds);
    lullockAdvanceAudio(session.audio, session.dimming.volume, seconds);
    if (lullockSettledCount(session.rings) === 3 && session.settledAt === null) {
      session.settledAt = time;
    }
    // A beat of quiet after the last ring, then the breathing cue.
    if (session.settledAt !== null && time - session.settledAt > 1.6) {
      session.phase = 'breathing';
      session.breathing = lullockMakeBreathing();
    }
  } else if (session.phase === 'breathing') {
    lullockAdvanceBreathing(session.breathing, seconds);
    lullockAdvanceDimming(session.dimming, 3, seconds);
    lullockAdvanceAudio(session.audio, session.dimming.volume, seconds);
    if (session.breathing.done) session.phase = 'goodnight';
  }

  lullockDrawFrame(context, session, time);
  requestAnimationFrame(lullockFrame);
}
requestAnimationFrame(lullockFrame);
