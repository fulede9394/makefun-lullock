// Sound, generated, never fetched: a soft two-tone pad that hums under
// the puzzle and a single quiet chime when a ring settles. Everything is
// WebAudio oscillators, so the game ships no audio files at all.

import { lullockClamp } from './calm.js';

// The pad: two low sines a fifth apart through a gentle low-pass, plus
// a slow breathing wobble on its gain so it never sits dead still.
export function lullockMakeAudio() {
  return {
    context: null,
    padGain: null,
    padLevel: 0,
    started: false,
  };
}

// Browsers only allow sound after a gesture; call this from the first
// pointer or key press and the pad fades in from silence.
export function lullockStartAudio(audio) {
  if (audio.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const padGain = context.createGain();
    padGain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.connect(padGain);
    padGain.connect(context.destination);
    const voices = [
      { frequency: 110.0, gain: 0.5 },
      { frequency: 164.81, gain: 0.32 },
      { frequency: 220.0, gain: 0.18 },
    ];
    for (const voice of voices) {
      const tone = context.createOscillator();
      tone.type = 'sine';
      tone.frequency.value = voice.frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.value = voice.gain;
      tone.connect(voiceGain);
      voiceGain.connect(filter);
      tone.start();
    }
    // A slow wobble, one full swell every sixteen seconds.
    const wobble = context.createOscillator();
    wobble.type = 'sine';
    wobble.frequency.value = 1 / 16;
    const wobbleGain = context.createGain();
    wobbleGain.gain.value = 0.012;
    wobble.connect(wobbleGain);
    wobbleGain.connect(padGain.gain);
    wobble.start();
    audio.context = context;
    audio.padGain = padGain;
    audio.started = true;
  } catch {
    // Silence is a fine fallback for a wind-down; the game plays on.
    audio.started = false;
  }
}

// Ease the pad toward its target level every frame.
export function lullockAdvanceAudio(audio, volumeTarget, seconds) {
  if (!audio.started || !audio.context || !audio.padGain) return;
  const step = 1 - Math.exp(-1.2 * seconds);
  audio.padLevel += (volumeTarget - audio.padLevel) * step;
  const now = audio.context.currentTime;
  audio.padGain.gain.setTargetAtTime(
    lullockClamp(audio.padLevel, 0, 1) * 0.055,
    now,
    0.4,
  );
}

// One soft chime when a ring settles: a high sine that fades in four
// seconds, quiet enough never to startle.
export function lullockPlayChime(audio) {
  if (!audio.started || !audio.context) return;
  try {
    const context = audio.context;
    const chimeGain = context.createGain();
    chimeGain.gain.setValueAtTime(0, context.currentTime);
    chimeGain.gain.linearRampToValueAtTime(0.05, context.currentTime + 0.4);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 4);
    const chime = context.createOscillator();
    chime.type = 'sine';
    chime.frequency.value = 659.25;
    const fifth = context.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = 987.77;
    const fifthGain = context.createGain();
    fifthGain.gain.value = 0.35;
    chime.connect(chimeGain);
    fifth.connect(fifthGain);
    fifthGain.connect(chimeGain);
    chimeGain.connect(context.destination);
    chime.start();
    fifth.start();
    chime.stop(context.currentTime + 4.2);
    fifth.stop(context.currentTime + 4.2);
  } catch {
    // A missed chime is nothing; the glow still says the ring settled.
  }
}
