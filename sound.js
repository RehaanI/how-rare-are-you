// Picnic music and answer sounds, all made in code. Nothing plays before the first press, as browsers require.
(() => {
  const RATE = 32000, BEAT = 0.6;
  let saved = null;
  try { saved = localStorage.getItem('sound'); } catch {} // storage can be blocked
  let on = saved !== 'off', ctx = null, out, started = false;

  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  // A plucked string (Karplus-Strong). Added into buf at `at` seconds, wrapping round the end so loops join up.
  function pluck(buf, midi, at, gain, seconds = 1.2) {
    const period = RATE / hz(midi) - 0.5, n = Math.floor(period), f = period - n;
    const len = Math.floor(seconds * RATE), y = new Float32Array(len), start = Math.floor(at * RATE);
    let soft = 0, last = 0;
    for (let i = 0; i < len; i++) {
      if (i < n) y[i] = soft += (Math.random() * 2 - 1 - soft) * 0.45;
      else {
        const now = (1 - f) * y[i - n] + f * (y[i - n - 1] || 0);
        y[i] = 0.497 * (now + last);
        last = now;
      }
      buf[(start + i) % buf.length] += y[i] * gain * Math.min(1, (len - i) / 1600);
    }
  }

  // Sixteen easy bars: bass, off-beat strums and a little tune.
  async function compose() {
    const C = [48, 60, 64, 67], A7 = [45, 61, 64, 67], D7 = [50, 60, 66, 69], G7 = [43, 59, 65, 67], F = [41, 60, 65, 69], Fm = [41, 60, 65, 68];
    const bars = [C, A7, D7, G7, C, A7, D7, G7, F, Fm, C, A7, D7, G7, C, G7];
    // [beat, note] for each bar
    const tune = [
      [[0, 76], [1.66, 79], [2, 76]], [[0, 73], [2, 76]], [[0, 74], [1.66, 78], [2, 74]], [[0, 71]],
      [[0, 76], [1, 79], [1.66, 81], [2, 79]], [[0, 76], [2, 73]], [[0, 74], [1, 72], [2, 69]], [[0, 71], [2, 67]],
      [[0, 72], [1.66, 77], [2, 81]], [[0, 80], [2, 77]], [[0, 79], [1.66, 76], [2, 72]], [[0, 73], [2, 76]],
      [[0, 78], [1, 74], [2, 72]], [[0, 71], [1.66, 74], [2, 77]], [[0, 76], [2, 72]], [],
    ];
    const buf = new Float32Array(Math.round(bars.length * 4 * BEAT * RATE));
    for (const [b, [bass, ...chord]] of bars.entries()) {
      await new Promise(r => setTimeout(r, 15)); // a bar at a time, so the globe keeps turning
      const at = beat => (b * 4 + beat) * BEAT;
      pluck(buf, bass, at(0), 0.9);
      pluck(buf, bass + (bass > 46 ? -5 : 7), at(2), 0.7);
      for (const beat of [1, 3, 3.66]) chord.forEach((note, i) => pluck(buf, note, at(beat) + i * 0.012, beat > 3 ? 0.16 : 0.28, 0.45));
      for (const [beat, note] of tune[b]) pluck(buf, note, at(beat), 0.55, 1.4);
    }
    const peak = buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    return buf.map(v => v / peak);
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
  const note = (midi, gain) => { const buf = new Float32Array(RATE); pluck(buf, midi, 0, 1, 0.9); play(buf, gain); };
  const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];

  const EFFECTS = {
    // Two pencil strokes, then a note that climbs as you get through the quiz.
    tick(step) {
      play(clip(0.2, t => noise() * (t < 0.07 ? Math.sin(t / 0.07 * Math.PI) : t > 0.09 ? Math.sin((t - 0.09) / 0.11 * Math.PI) : 0)), 0.2, { filter: ['bandpass', 3800] });
      note(SCALE[Math.min(step, SCALE.length - 1)], 0.5);
    },
    skip() { note(55, 0.4); },
    back(step) { note(SCALE[Math.min(step, SCALE.length - 1)] - 12, 0.4); },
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
      song.then(tune => play(tune, 0.24, { loop: true }));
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
