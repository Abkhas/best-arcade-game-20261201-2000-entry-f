// CLOCKWORK DASH — audio.js
// Synthesised WebAudio only — no audio files, nothing copied.
// Tick (clock), wind whirr, dash whoosh, gear clink, king slam.

export function createAudio() {
  let ctx = null;
  const ac = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)());
  function blip(freq, dur, type, vol, slideTo) {
    try {
      const c = ac();
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    } catch { /* audio is optional */ }
  }
  return {
    tick() { blip(1200, 0.05, 'square', 0.04); },
    wind() { blip(180, 0.18, 'sawtooth', 0.03, 420); },
    dash() { blip(300, 0.25, 'sawtooth', 0.08, 1400); },
    clink() { blip(2200, 0.08, 'triangle', 0.06, 1600); },
    slam() { blip(90, 0.4, 'sine', 0.12, 40); },
    overwind() { blip(500, 0.5, 'sawtooth', 0.07, 2400); },
  };
}
