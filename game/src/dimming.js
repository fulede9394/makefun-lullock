// Dimming: the room darkens and quiets as the puzzle settles.
// Progress is the count of settled rings (0..3). Everything here moves
// smoothly — no sudden jump in light or volume, ever.

import { lullockClamp, lullockEaseToward } from './calm.js';

// The dim level a given progress calls for: 0 at the start, 0.62 when
// every ring has settled and the breathing cue begins.
export function lullockDimTarget(settledCount) {
  return lullockClamp(settledCount / 3, 0, 1) * 0.62;
}

// The pad volume a given progress calls for: full at the start, a fifth
// as loud once the room is dim, so the quiet arrives with the dark.
export function lullockVolumeTarget(settledCount) {
  return 1 - lullockClamp(settledCount / 3, 0, 1) * 0.8;
}

// The live dimming state, eased toward its targets every frame so the
// light and the sound glide rather than step.
export function lullockMakeDimming() {
  return { level: 0, volume: 1 };
}

export function lullockAdvanceDimming(dimming, settledCount, seconds) {
  dimming.level = lullockEaseToward(dimming.level, lullockDimTarget(settledCount), 1.4, seconds);
  dimming.volume = lullockEaseToward(dimming.volume, lullockVolumeTarget(settledCount), 1.4, seconds);
}

// Sky colours for a dim level: dusk indigo at the start, deep night
// by the end, always low contrast and readable.
export function lullockSkyColours(level) {
  const mix = (bright, dark) => {
    const t = level;
    return [
      Math.round(bright[0] + (dark[0] - bright[0]) * t),
      Math.round(bright[1] + (dark[1] - bright[1]) * t),
      Math.round(bright[2] + (dark[2] - bright[2]) * t),
    ];
  };
  return {
    top: mix([43, 52, 96], [10, 13, 34]),
    bottom: mix([94, 82, 128], [24, 26, 58]),
    starAlpha: 0.9 - level * 0.55,
    moonGlow: 0.55 - level * 0.25,
  };
}

export function lullockCssColour(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}
