(() => {
  const { WORLD, QUESTIONS, countLike } = Rarity;
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  let answers = {}, step = 0, shown = WORLD, ticker = 0, shareText = '';

  // Two significant figures: the data doesn't deserve more.
  function people(n) {
    if (n < 1) return 'Fewer than 1';
    const r = n < 10 ? Math.round(n) : Number(n.toPrecision(2));
    if (r >= 1e12) return `${(r / 1e12).toLocaleString('en')} trillion`;
    if (r >= 1e9) return `${r / 1e9} billion`;
    if (r >= 1e6) return `${r / 1e6} million`;
    return r.toLocaleString('en');
  }
  function percent(share) {
    const p = Number((share * 100).toPrecision(2));
    const places = p >= 10 ? 0 : 1 - Math.floor(Math.log10(p));
    return `${Number(p.toFixed(Math.min(20, places))).toLocaleString('en', { maximumFractionDigits: 20 })}%`;
  }
  const oneIn = share => `1 in ${share > 0.1 ? Number((1 / share).toFixed(1)) : people(1 / share)}`;

  // The height figures cover adults only, so under-20s don't get that question.
  const steps = () => QUESTIONS.filter(q => !(q.id === 'height' && answers.age === 'u20'));

  function showCount(target) {
    cancelAnimationFrame(ticker);
    const from = shown, began = performance.now();
    $('count-label').textContent = Object.keys(answers).length
      ? (target < 1.5 ? 'person like you' : 'people like you so far') : 'people to start with';
    const tick = now => {
      const t = still.matches ? 1 : Math.min(1, Math.max(0, now - began) / 900);
      shown = from * (target / from) ** (1 - (1 - t) ** 3); // a steady ratio, so small numbers stay visible
      $('count').textContent = people(shown);
      if (t < 1) ticker = requestAnimationFrame(tick);
    };
    tick(began);
  }

  function screen(name) {
    document.body.dataset.screen = name;
    for (const id of ['start', 'quiz', 'result']) $(id).hidden = id !== name;
    scrollTo(0, 0);
  }

  function ask() {
    const list = steps(), q = list[step];
    screen('quiz');
    $('question').textContent = q.text;
    $('hint').textContent = q.hint || '';
    $('progress').textContent = `${step + 1} of ${list.length}`;
    $('options').replaceChildren(...q.options.map(o => {
      const b = document.createElement('button');
      b.setAttribute('aria-pressed', answers[q.id] === o.id);
      if (o.swatch) {
        const s = document.createElement('span');
        s.className = 'swatch';
        s.style.background = o.swatch;
        b.append(s);
      }
      b.append(o.label);
      if (o.note) {
        const n = document.createElement('small');
        n.textContent = o.note;
        b.append(' ', n);
      }
      b.onclick = () => answer(q.id, o.id);
      return b;
    }));
    const n = countLike(answers);
    showCount(n);
    Globe.show(n / WORLD);
    $('question').focus({ preventScroll: true });
  }

  function answer(id, value) {
    if (value) answers[id] = value;
    else delete answers[id];
    if (answers.age === 'u20') delete answers.height;
    step++;
    if (step < steps().length) ask();
    else finish();
  }

  function finish() {
    const n = countLike(answers), share = n / WORLD;
    const picked = QUESTIONS.filter(q => answers[q.id]).map(q => ({
      trait: q.options.find(o => o.id === answers[q.id]).trait,
      share: countLike({ [q.id]: answers[q.id] }) / WORLD,
    })).sort((a, b) => a.share - b.share);

    screen('result');
    $('percent').textContent = percent(share);
    $('percent').style.setProperty('--length', percent(share).length);
    if (!picked.length) {
      $('summary').textContent = 'You skipped every question, so you match everyone alive. Play again and answer a few.';
    } else if (n < 1) {
      $('summary').textContent = `That’s ${oneIn(share)}, and there are only ${people(WORLD)} of us. You may be the only one.`;
    } else {
      $('summary').textContent = `That’s ${oneIn(share)}, or about ${people(n)} ${Math.round(n) === 1 ? 'person' : 'people'} in the whole world.`;
    }
    $('rarest').textContent = picked.length
      ? `Your rarest answer: ${picked[0].trait}, true of ${oneIn(picked[0].share)} people.` : '';
    $('share').hidden = !picked.length;
    $('share-status').textContent = '';
    shareText = `I’m ${oneIn(share)}. How rare are you?`;
    Globe.show(share, picked.length > 0);
    $('result-title').focus({ preventScroll: true });
  }

  async function shareResult() {
    const url = location.protocol.startsWith('http') ? location.origin + location.pathname : '';
    const text = url ? `${shareText} ${url}` : shareText;
    try {
      if (navigator.share) return await navigator.share(url ? { text: shareText, url } : { text });
      await navigator.clipboard.writeText(text);
      $('share-status').textContent = 'Copied. Paste it anywhere.';
    } catch (e) {
      if (e.name !== 'AbortError') $('share-status').textContent = `Copy this to share it: ${text}`;
    }
  }

  $('begin').onclick = () => { answers = {}; step = 0; shown = WORLD; ask(); };
  $('back').onclick = () => {
    if (step === 0) { screen('start'); Globe.show(1); $('begin').focus(); return; }
    step--;
    delete answers[steps()[step].id];
    ask();
  };
  $('skip').onclick = () => answer(steps()[step].id);
  $('share').onclick = shareResult;
  $('again').onclick = $('begin').onclick;
})();
