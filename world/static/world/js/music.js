// Generative, relaxing background music made live with WebAudio (no audio files):
// a warm pad over a slow chord loop, a soft bass, and gentle pentatonic plucks, all through a reverb.
const CHORDS = [
  { root: 48, notes: [60, 64, 67, 71] }, // Cmaj7
  { root: 45, notes: [57, 60, 64, 67] }, // Am7
  { root: 41, notes: [57, 60, 64, 69] }, // Fmaj7
  { root: 43, notes: [55, 59, 62, 69] }, // G6
];
const SCALE = [0, 2, 4, 7, 9]; // C major pentatonic, always consonant over these chords
const CHORD_SECONDS = 8;
const VOLUME = 0.5;

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function createMusic() {
  let ctx = null;
  let master = null;
  let reverbIn = null;
  let timer = 0;
  let nextChordAt = 0;
  let chordIndex = 0;
  let nextNoteAt = 0;
  let on = false;

  function impulse(seconds = 3.2) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const conv = ctx.createConvolver();
    conv.buffer = impulse();
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    conv.connect(wet).connect(master);
    reverbIn = ctx.createGain();
    reverbIn.connect(conv);
    const dry = ctx.createGain();
    dry.gain.value = 0.7;
    dry.connect(master);
    reverbIn.dry = dry;
  }

  function route(node) {
    node.connect(reverbIn);
    node.connect(reverbIn.dry);
  }

  function pad(midi, t0, dur) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 2.5);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur + 2.5);
    [-6, 6].forEach((detune) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = hz(midi);
      o.detune.value = detune;
      o.connect(lp);
      o.start(t0);
      o.stop(t0 + dur + 2.6);
    });
    lp.connect(g);
    route(g);
  }

  function bass(midi, t0) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = hz(midi - 12);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + CHORD_SECONDS);
    o.connect(g);
    route(g);
    o.start(t0);
    o.stop(t0 + CHORD_SECONDS + 0.1);
  }

  function pluck(midi, t0, vel = 1) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.09 * vel, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
    const a = ctx.createOscillator();
    a.type = 'sine';
    a.frequency.value = hz(midi);
    const b = ctx.createOscillator();
    b.type = 'triangle';
    b.frequency.value = hz(midi + 12);
    const bg = ctx.createGain();
    bg.gain.value = 0.18;
    a.connect(g);
    b.connect(bg).connect(g);
    route(g);
    [a, b].forEach((o) => { o.start(t0); o.stop(t0 + 2.5); });
  }

  function schedule() {
    const horizon = ctx.currentTime + 2;
    while (nextChordAt < horizon) {
      const chord = CHORDS[chordIndex % CHORDS.length];
      chord.notes.forEach((n) => pad(n, nextChordAt, CHORD_SECONDS));
      bass(chord.root, nextChordAt);
      chordIndex += 1;
      nextChordAt += CHORD_SECONDS;
    }
    while (nextNoteAt < horizon) {
      const chord = CHORDS[Math.max(0, chordIndex - 1) % CHORDS.length];
      const degree = SCALE[Math.floor(Math.random() * SCALE.length)];
      const octave = 72 + (Math.random() < 0.3 ? 12 : 0);
      // Land on the chord root's pitch class at times so the melody feels anchored.
      const midi = Math.random() < 0.25 ? chord.notes[Math.floor(Math.random() * 4)] + 12 : octave + degree;
      pluck(midi, nextNoteAt, 0.6 + Math.random() * 0.5);
      nextNoteAt += [0.9, 1.35, 1.8, 2.7, 3.6][Math.floor(Math.random() * 5)];
    }
  }

  const api = {
    get playing() { return on; },
    async start() {
      if (on) return;
      if (!ctx) build();
      await ctx.resume();
      on = true;
      const now = ctx.currentTime;
      nextChordAt = Math.max(nextChordAt, now + 0.1);
      nextNoteAt = Math.max(nextNoteAt, now + 1.5);
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(VOLUME, now + 3);
      schedule();
      timer = setInterval(schedule, 500);
    },
    stop() {
      if (!on) return;
      on = false;
      clearInterval(timer);
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 1);
      // Let queued notes ring out silently, then freeze the clock and drop them.
      setTimeout(() => { if (!on) ctx.suspend(); }, 1100);
      nextChordAt = 0;
      nextNoteAt = 0;
    },
  };
  return api;
}
