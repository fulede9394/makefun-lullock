// Lullock — the bedtime puzzle that dims you to sleep.
// One session: three slow moon-phase rings turn around a quiet moon.
// Settle every ring under the moonbeam, the room dims and quiets,
// and the session ends on a short breathing cue. No score, no timer,
// no fail state, nothing fast. A wind-down for a tired adult.

// A tiny deterministic generator, so a screenshot run can replay the
// exact same sky. Play sessions seed it from the clock instead.
export function lullockSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Clamp a number into a range; the workhorse of every gentle easing here.
export function lullockClamp(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

// Ease a value toward a target by a fraction of the remaining distance,
// frame-rate independent through the elapsed seconds.
export function lullockEaseToward(current, target, rate, seconds) {
  const step = 1 - Math.exp(-rate * seconds);
  return current + (target - current) * step;
}

// Wrap an angle into the -PI..PI range so ring math never drifts.
export function lullockWrapAngle(angle) {
  const twoPi = Math.PI * 2;
  let wrapped = angle % twoPi;
  if (wrapped > Math.PI) wrapped -= twoPi;
  if (wrapped < -Math.PI) wrapped += twoPi;
  return wrapped;
}
