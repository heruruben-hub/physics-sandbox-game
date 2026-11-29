// Tumbleworks: every sound is synthesized with WebAudio — no audio files.
// A tiny synth: short oscillator blips for placing, filtered noise for
// thuds, a snap for breaking joints and a little arpeggio for goals.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let lastThud = 0;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }

  function noise(dur, vol, cutoff) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    place() { tone(420, 0.08, 'triangle', 0.12, 620); },
    thud(strength) {
      const now = performance.now();
      if (now - lastThud < 90) return;
      lastThud = now;
      noise(0.09, Math.min(0.25, 0.05 + strength * 0.0004), 500 + strength);
    },
    snap() { tone(180, 0.12, 'sawtooth', 0.14, 60); noise(0.06, 0.12, 1800); },
    pop() { tone(160, 0.25, 'sine', 0.25, 40); noise(0.3, 0.3, 900); },
    goal() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 110);
      });
    },
    click() { tone(700, 0.05, 'square', 0.06); },
  };
}
