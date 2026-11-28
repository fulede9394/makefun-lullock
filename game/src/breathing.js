// The closing breathing cue: four slow breaths, five seconds in and
// five seconds out, then goodnight. No counting, no timer on screen —
// just a circle that grows and shrinks and two quiet words.

export const BREATH_IN_SECONDS = 5;
export const BREATH_OUT_SECONDS = 5;
export const BREATH_CYCLES = 4;

// One breathing session: how far through it the player is.
export function lullockMakeBreathing() {
  return { elapsed: 0, done: false };
}

export function lullockAdvanceBreathing(breathing, seconds) {
  if (breathing.done) return;
  breathing.elapsed += seconds;
  const cycleSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  if (breathing.elapsed >= cycleSeconds * BREATH_CYCLES) {
    breathing.elapsed = cycleSeconds * BREATH_CYCLES;
    breathing.done = true;
  }
}

// Where the breath is right now: whether to breathe in or out, how big
// the circle should be (0..1), and which quiet word to show.
export function lullockBreathNow(breathing) {
  const cycleSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const inCycle = breathing.elapsed % cycleSeconds;
  const breathingIn = inCycle < BREATH_IN_SECONDS;
  const phase = breathingIn
    ? inCycle / BREATH_IN_SECONDS
    : 1 - (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  // Ease the circle so it never snaps at the turn of a breath.
  const eased = phase * phase * (3 - 2 * phase);
  return {
    breathingIn,
    scale: 0.45 + eased * 0.55,
    label: breathingIn ? 'Breathe in…' : 'Breathe out…',
    cycle: Math.min(BREATH_CYCLES, Math.floor(breathing.elapsed / cycleSeconds) + 1),
  };
}
