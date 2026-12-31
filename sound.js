// Chill music and answer sounds, all made in code. Nothing plays before the first press, as browsers require.
(() => {
  const RATE = 32000, BEAT = 60 / 70;
  let saved = null;
  try { saved = localStorage.getItem('sound'); } catch {} // storage can be blocked
  let on = saved !== 'off', ctx = null, out, started = false;

  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  // A soft electric piano note. Added into buf at `at` seconds, wrapping round the end so loops join up.
  function key(buf, midi, at, gain, seconds) {
    const w = 2 * Math.PI * hz(midi) / RATE, len = Math.floor(seconds * RATE), start = Math.floor(at * RATE);
    for (let i = 0; i < len; i++) {
      const t = i / RATE, p = w * i;
      const shape = Math.min(1, t / 0.02) * Math.exp(-t * 1.5) * Math.min(1, (len - i) / (0.3 * RATE));
      buf[(start + i) % buf.length] += gain * shape * Math.sin(p + 0.7 * Math.exp(-t * 5) * Math.sin(p));
    }
  }

  // Sixteen slow bars: low bass, warm chords and a few notes on top.
  async function compose() {
    const F = [41, 57, 60, 64, 67], Em = [40, 55, 59, 62, 67], Dm = [38, 53, 57, 60, 64], C = [48, 55, 59, 62, 64], G = [43, 53, 57, 59, 64], Am = [45, 55, 60, 64, 67];
    const bars = [F, Em, Dm, C, F, Em, Dm, G, Am, Dm, G, C, F, Em, Dm, C];
    // [beat, note] for each bar
    const tune = [
      [[1, 76], [2.5, 79]], [[1, 74]], [[1, 72], [2.5, 69]], [],
      [[1, 76], [2.5, 79], [3.5, 81]], [[1.5, 79]], [[1, 76], [2.5, 72]], [[1, 74]],
      [[0.5, 72], [2, 76]], [[1, 77], [2.5, 76]], [[1, 74], [3, 71]], [[1, 72]],
      [[1, 69], [2.5, 72]], [[1, 74]], [[1, 72], [2.5, 69]], [[1, 67]],
    ];
    const buf = new Float32Array(Math.round(bars.length * 4 * BEAT * RATE));
    for (const [b, [bass, ...chord]] of bars.entries()) {
      const notes = [[0, bass, 0.5, 3], [2.5, bass, 0.3, 1.2]];
      chord.forEach((note, i) => notes.push([i * 0.04, note, 0.22, 3.4], [2.5 + i * 0.03, note, 0.11, 1.8]));
      for (const [beat, note] of tune[b]) notes.push([beat, note, 0.2, 2.6]);
      for (const [beat, note, gain, seconds] of notes) {
        await new Promise(r => setTimeout(r)); // a note at a time, so the globe keeps turning
        key(buf, note, (b * 4 + beat) * BEAT, gain, seconds);
      }
    }
    return buf;
  }

  function play(samples, gain, { loop = false, filter } = {}) {
    const buffer = ctx.createBuffer(1, samples.length, RATE), src = ctx.createBufferSource(), vol = ctx.createGain();
    buffer.copyToChannel(samples, 0);
    src.buffer = buffer;
    src.loop = loop;
    vol.gain.value = gain;
    let node = src;
    if (filter) {
      const f = ctx.createBiquadFilter();
      [f.type, f.frequency.value] = filter;
      node = src.connect(f);
    }
    node.connect(vol).connect(out);
    src.start();
  }

  const clip = (seconds, wave) => Float32Array.from({ length: seconds * RATE }, (_, i) => wave(i / RATE));
  const noise = () => Math.random() * 2 - 1;
  const note = (midi, gain) => { const buf = new Float32Array(RATE); key(buf, midi, 0, 1, 1); play(buf, gain); };
  const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];

  const EFFECTS = {
    // Two pencil strokes, then a note that climbs as you get through the quiz.
    tick(step) {
      play(clip(0.2, t => noise() * (t < 0.07 ? Math.sin(t / 0.07 * Math.PI) : t > 0.09 ? Math.sin((t - 0.09) / 0.11 * Math.PI) : 0)), 0.2, { filter: ['bandpass', 3800] });
      note(SCALE[Math.min(step, SCALE.length - 1)], 0.25);
    },
    skip() { note(55, 0.25); },
    back(step) { note(SCALE[Math.min(step, SCALE.length - 1)] - 12, 0.25); },
    // The lid landing on the plate.
    lid() {
      play(clip(0.9, t => Math.exp(-t * 7) * (Math.sin(2 * Math.PI * 620 * t) + 0.5 * Math.sin(2 * Math.PI * 1490 * t) + 0.25 * Math.sin(2 * Math.PI * 2630 * t))), 0.1);
    },
    // Order up: a counter bell and a sizzle.
    done() {
      play(clip(2, t => Math.exp(-t * 2.6) * (Math.sin(2 * Math.PI * 2093 * t) + 0.4 * Math.sin(2 * Math.PI * 5650 * t) * Math.exp(-t * 4))), 0.16);
      play(clip(2.2, t => noise() * Math.min(1, t * 6) * Math.exp(-t * 1.7) * (Math.random() < 0.02 ? 2.5 : 0.6)), 0.09, { filter: ['highpass', 3000] });
    },
  };

  // Call from a press, or the browser keeps it silent.
  function start() {
    started = true;
    if (!on) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
      song.then(tune => play(tune, 0.3, { loop: true, filter: ['lowpass', 1800] }));
    }
    ctx.resume();
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (on && started) ctx.resume();
  });
  const song = compose();

  window.Sound = {
    get on() { return on; },
    start,
    play(name, step) { if (on && ctx) EFFECTS[name](step); },
    toggle() {
      on = !on;
      try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch {}
      if (on) start();
      else ctx?.suspend();
    },
  };
})();
