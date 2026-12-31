(() => {
  const { WORLD, QUESTIONS, countLike } = Rarity;
  const $ = id => document.getElementById(id);

  let answers = {}, step = 0, shown = WORLD, ticker = 0, shareText = '', busy = false, countdown = 0;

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

  // How cooked each share of the world is, set so most full games land in the middle. The globe has a matching look for each step.
  const DONENESS = [
    { from: 2.5e-3, name: 'well done' },
    { from: 5e-4, name: 'medium well' },
    { from: 1e-4, name: 'medium' },
    { from: 1e-5, name: 'medium rare' },
    { from: 2e-7, name: 'rare' },
    { from: 1 / WORLD, name: 'blue rare' },
    { from: 0, name: 'still mooing' },
  ];
  const doneness = share => DONENESS.findIndex(d => share >= d.from);

  // Shows this share of the world on the plate. Steam fades as you get rarer.
  function serve(share, faceYou) {
    const level = doneness(share);
    Globe.show(share, level, faceYou);
    $('steam').style.opacity = Math.max(0, 1 - level / 4);
  }

  // The height figures cover adults only, so under-20s don't get that question.
  const steps = () => QUESTIONS.filter(q => !(q.id === 'height' && answers.age === 'u20'));

  function showCount(target) {
    cancelAnimationFrame(ticker);
    const from = shown, began = performance.now();
    $('count-label').textContent = Object.keys(answers).length
      ? (target < 1.5 ? 'person like you' : 'people like you so far') : 'people to start with';
    const tick = now => {
      const t = Motion.still ? 1 : Math.min(1, Math.max(0, now - began) / 900);
      shown = from * (target / from) ** (1 - (1 - t) ** 3); // a steady ratio, so small numbers stay visible
      $('count').textContent = people(shown);
      if (t < 1) ticker = requestAnimationFrame(tick);
    };
    tick(began);
  }

  function screen(name) {
    document.body.dataset.screen = name;
    for (const id of ['start', 'quiz', 'result']) $(id).hidden = id !== name;
    scrollTo({ top: 0, behavior: Motion.still ? 'auto' : 'smooth' });
  }

  function ask() {
    const list = steps(), q = list[step];
    screen('quiz');
    $('question').textContent = q.text;
    $('hint').textContent = q.hint || '';
    $('dots').hidden = !q.dots;
    $('progress').textContent = `${step + 1} of ${list.length}`;
    $('options').replaceChildren(...q.options.map(o => {
      const b = document.createElement('button');
      b.setAttribute('aria-pressed', answers[q.id] === o.id);
      const box = document.createElement('span'), label = document.createElement('span');
      box.className = 'box';
      box.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 24 15 34 36 5"/></svg>';
      label.append(o.label);
      b.append(box, label);
      if (o.swatch) {
        const s = document.createElement('span');
        s.className = 'swatch';
        s.style.background = o.swatch;
        b.append(s);
      }
      if (o.note) {
        const n = document.createElement('small');
        n.textContent = o.note;
        label.append(' ', n);
      }
      b.onclick = () => tick(b, () => answer(q.id, o.id));
      return b;
    }));
    const n = countLike(answers);
    showCount(n);
    serve(n / WORLD);
    $('question').focus({ preventScroll: true });
  }

  // Let the red tick land before moving on, and ignore extra taps meanwhile.
  function tick(button, next) {
    if (busy) return;
    busy = true;
    Sound.play('tick', step);
    for (const b of $('options').children) b.setAttribute('aria-pressed', b === button);
    if (!Motion.still) {
      document.querySelectorAll('.food').forEach((food, i) => food.animate(
        [{ translate: '0 0' }, { translate: '0 -1.1rem', rotate: `${i % 2 ? 9 : -9}deg` }, { translate: '0 0' }],
        { duration: 420, delay: i * 45, easing: 'cubic-bezier(.3, 0, .3, 1)', composite: 'add' }));
    }
    setTimeout(() => { busy = false; next(); }, Motion.still ? 0 : 320);
  }

  const EASE = 'cubic-bezier(.3, 0, .1, 1)';
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // Glide from what's on the pad now to whatever render() puts there. direction: 1 forward, -1 back.
  async function glide(part, render, direction = 1) {
    if (Motion.still) return render();
    busy = true;
    const paper = $('paper'), from = paper.offsetHeight, away = `${direction * 2}rem 0`;
    const leaving = $(part).animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: `${direction * -2}rem 0` }],
      { duration: 200, easing: 'ease-in', fill: 'forwards' });
    await wait(200);
    render();
    leaving.cancel();
    $(part).animate([{ opacity: 0, translate: away }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.1, .7, .2, 1)' });
    paper.animate([{ height: `${from}px` }, { height: `${paper.offsetHeight}px` }], { duration: 420, easing: EASE });
    busy = false;
  }

  function answer(id, value) {
    if (value) answers[id] = value;
    else delete answers[id];
    if (answers.age === 'u20') delete answers.height;
    step++;
    if (step < steps().length) glide('card', ask);
    else cover().then(() => glide('slip', finish));
  }

  // The big finish: a silver lid drops over the plate and rattles, then finish() whips it off.
  async function cover() {
    if (Motion.still) return;
    busy = true;
    scrollTo({ top: 0, behavior: 'smooth' });
    $('lid').animate([{ opacity: 0, translate: '0 -70vh', scale: 1.5, rotate: '-50deg' }, { opacity: 1, offset: 0.4 }, { opacity: 1, translate: '0 0', scale: 1, rotate: '0deg' }],
      { duration: 550, easing: 'cubic-bezier(.4, 0, .7, 1)', fill: 'forwards' });
    await wait(530);
    Sound.play('lid');
    $('lid').animate([0, 5, -5, 4, -4, 2, 0].map((r, i) => ({ rotate: `${r}deg`, translate: `${i % 2 ? 4 : -4}px 0` })), { duration: 650 });
    await wait(700);
  }

  function reveal(level) {
    if (Motion.still) return;
    const lid = $('lid'), { left, top, width } = lid.getBoundingClientRect();
    const up = lid.animate([{ opacity: 1, translate: '0 0', scale: 1, rotate: '0deg' }, { opacity: 1, offset: 0.7 }, { opacity: 0, translate: '30vw -90vh', scale: 1.7, rotate: '80deg' }],
      { duration: 900, easing: 'cubic-bezier(.5, 0, .8, .6)' });
    up.onfinish = () => lid.getAnimations().forEach(a => a.cancel());

    // The rarer you are, the more sprinkles.
    for (let i = 0; i < 40 + level * 20; i++) {
      const dot = document.createElement('i'), angle = Math.random() * 2 * Math.PI, far = width * (0.35 + Math.random() * 0.75);
      const x = Math.cos(angle) * far, y = Math.sin(angle) * far;
      dot.style.cssText = `left:${left + width / 2}px;top:${top + width / 2}px;background:${['#ffc928', '#ff8fb8', '#5cc9a0', '#6bb8f5', '#fff'][i % 5]};rotate:${Math.random() * 360}deg`;
      $('burst').append(dot);
      dot.animate([
        { translate: '0 0', scale: 0 },
        { translate: `${x}px ${y}px`, scale: 1.3, offset: 0.35, easing: 'cubic-bezier(.5, 0, 1, .6)' },
        { translate: `${x * 1.25}px ${y + innerHeight}px`, scale: 1 },
      ], { duration: 1700 + Math.random() * 1100, delay: 250, easing: 'cubic-bezier(.1, .8, .3, 1)', fill: 'both' }).onfinish = () => dot.remove();
    }
  }

  // The percentage tumbles down from 100% to yours.
  function countDown(share, text) {
    const label = $('percent'), began = performance.now(), run = ++countdown;
    (function frame(now) {
      const t = Math.min(1, Math.max(0, now - began) / 1200);
      if (run !== countdown) return;
      if (Motion.still || t === 1) { label.textContent = text; return; }
      label.textContent = percent(share ** (1 - (1 - t) ** 2));
      requestAnimationFrame(frame);
    })(began);
  }

  function finish() {
    const n = countLike(answers), share = n / WORLD;
    const picked = QUESTIONS.filter(q => answers[q.id]).map(q => ({
      trait: q.options.find(o => o.id === answers[q.id]).trait,
      share: countLike({ [q.id]: answers[q.id] }) / WORLD,
    })).sort((a, b) => a.share - b.share);

    screen('result');
    Sound.play('done');
    $('doneness').textContent = DONENESS[doneness(share)].name;
    const pc = n < 1 ? 'Roughly 0%' : percent(share);
    countDown(Math.max(share, 1 / WORLD), pc);
    $('percent').style.setProperty('--length', pc.length);
    if (!picked.length) {
      $('summary').textContent = 'You skipped every question, so you match everyone alive. Order again and answer a few.';
    } else if (n < 1) {
      $('summary').textContent = `The odds of someone like you are ${share > 1e-15 ? oneIn(share) : 'too long to fit on this receipt'}, and there are only ${people(WORLD)} of us. You may be the only one.`;
    } else {
      $('summary').textContent = `That’s ${oneIn(share)}, or about ${people(n)} ${Math.round(n) === 1 ? 'person' : 'people'} in the whole world.`;
    }
    $('receipt').replaceChildren(...picked.slice(0, 6).map((p, i) => {
      const li = document.createElement('li'), odds = document.createElement('span');
      odds.textContent = oneIn(p.share);
      li.style.setProperty('--i', i);
      li.append(p.trait, odds);
      return li;
    }));
    $('share').hidden = !picked.length;
    $('share-status').textContent = '';
    shareText = `I’m ${DONENESS[doneness(share)].name}: ${n < 1 ? 'one of a kind' : oneIn(share)}. How rare are you?`;
    serve(share, picked.length > 0);
    reveal(doneness(share));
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

  $('begin').onclick = () => {
    if (busy) return;
    Sound.start();
    answers = {}; step = 0; shown = WORLD;
    glide('slip', ask);
  };
  $('back').onclick = () => {
    if (busy) return;
    Sound.play('back', step);
    if (step === 0) { glide('slip', () => { screen('start'); serve(1); $('begin').focus({ preventScroll: true }); }, -1); return; }
    step--;
    delete answers[steps()[step].id];
    glide('card', ask, -1);
  };
  $('skip').onclick = () => {
    if (busy) return;
    Sound.play('skip');
    answer(steps()[step].id);
  };

  // Ants carry the eaten dots away from the plate.
  $('ants').innerHTML = ['#ffc928', '#ff8fb8', '#5cc9a0', '#6bb8f5', '#ffc928', '#5cc9a0', '#ff8fb8', '#6bb8f5'].map((loot, i) => `
    <svg style="--i:${i}" viewBox="0 0 60 40">
      <g fill="none" stroke="#3b0a12" stroke-width="2" stroke-linecap="round">
        <path class="legs" d="M27 22 20 10M31 22V9M35 22 43 11M27 24 19 35M31 24V36M35 24 43 35"/>
        <path d="M17 20 8 13M17 23 7 25"/>
      </g>
      <g fill="#3b0a12"><ellipse cx="45" cy="23" rx="10" ry="7"/><ellipse cx="31" cy="23" rx="6" ry="4.5"/><circle cx="20" cy="22" r="5.5"/></g>
      <circle cx="9" cy="19" r="6.5" fill="${loot}"/>
    </svg>`).join('');

  drawDots($('dots'), QUESTIONS.find(q => q.dots).dots);

  const labelMotion = () => { $('motion').textContent = Motion.still ? 'Turn animation on' : 'Turn animation off'; };
  labelMotion();
  $('motion').onclick = () => {
    Motion.toggle();
    labelMotion();
    Globe.wake();
    if (Motion.still) for (const id of ['servings', 'burst', 'lid']) $(id).getAnimations({ subtree: true }).forEach(a => a.finish());
  };
  const labelSound = () => { $('sound').textContent = Sound.on ? 'Turn sound off' : 'Turn sound on'; };
  labelSound();
  $('sound').onclick = () => { Sound.toggle(); labelSound(); };
  $('share').onclick = shareResult;
  $('again').onclick = $('begin').onclick;
})();
