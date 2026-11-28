// Screenshot poses: ?shot=start shows the puzzle fresh and bright,
// ?shot=play shows it two rings in and dimmed, ?shot=end shows the
// closing breathing cue. The poses use the same fixed seed as a real
// session, so the screenshots are honest renders of the game itself.

import { lullockMakeBreathing } from './breathing.js';
import { lullockDimTarget } from './dimming.js';
import { RING_STEP } from './rings.js';

// Apply a ?shot= pose to a fresh session before its first frame.
export function lullockApplyShot(session, search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (shot === 'start') {
    session.dimming.level = 0;
    session.dimming.volume = 1;
    return 'start';
  }
  if (shot === 'play') {
    // Two rings home, the third turned halfway to its beam, the room
    // already dimmed and quieted.
    session.rings[0].settled = true;
    session.rings[0].turn = session.rings[0].settledTurn;
    session.rings[0].glow = 1;
    session.rings[1].settled = true;
    session.rings[1].turn = session.rings[1].settledTurn;
    session.rings[1].glow = 1;
    session.rings[2].turn = session.rings[2].settledTurn + RING_STEP * 2;
    session.dimming.level = lullockDimTarget(2);
    session.dimming.volume = 0.45;
    return 'play';
  }
  if (shot === 'end') {
    for (const ring of session.rings) {
      ring.settled = true;
      ring.turn = ring.settledTurn;
      ring.glow = 1;
    }
    session.dimming.level = lullockDimTarget(3);
    session.dimming.volume = 0.2;
    session.phase = 'breathing';
    session.breathing = lullockMakeBreathing();
    // Mid-inhale on the second breath: the circle is wide and the
    // words "Breathe in…" are on screen.
    session.breathing.elapsed = 12.5;
    return 'end';
  }
  return null;
}
