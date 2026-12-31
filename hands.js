// Arms reach over the table now and then, take the food away and bring something else.
(() => {
  const seg = [...Array(5)].map((_, i) => `<path transform="rotate(${i * 72} 60 60)" d="M60 50C46 44 44 26 60 20C76 26 74 44 60 50Z"/>`).join('');
  const leaf = 'M0 0C-9-3-15-9-13-15C-21-15-25-22-20-27C-24-33-18-39-12-37C-12-45-4-49 0-43C4-49 12-45 12-37C18-39 24-33 20-27C25-22 21-15 13-15C15-9 9-3 0 0Z';
  const FOOD = [
    // parsley
    `<path d="M60 118V56M60 84L36 68M60 84L84 68M60 102L42 92M60 102L78 92" fill="none" stroke="#4c8a3f" stroke-width="3.5" stroke-linecap="round"/>${
      [[60, 58, 0, 1], [36, 68, -52, .8], [84, 68, 52, .8], [42, 92, -75, .6], [78, 92, 75, .6]].map(([x, y, r, k]) =>
        `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="${leaf}" fill="#5fa74c"/><path d="M0-3V-34M0-14L-11-24M0-14L11-24" fill="none" stroke="#93cf7c" stroke-width="2" stroke-linecap="round"/></g>`).join('')}`,
    // peas
    `<g fill="#6fae45"><circle cx="30" cy="66" r="15"/><circle cx="58" cy="36" r="15"/><circle cx="66" cy="74" r="15"/><circle cx="96" cy="52" r="15"/></g><g fill="#b4e08e"><circle cx="25" cy="60" r="4.5"/><circle cx="53" cy="30" r="4.5"/><circle cx="61" cy="68" r="4.5"/><circle cx="91" cy="46" r="4.5"/></g>`,
    // strawberry
    `<path d="M60 112C30 96 14 64 24 42C34 26 50 30 60 34C70 30 86 26 96 42C106 64 90 96 60 112Z" fill="#dd2438"/><path d="M34 46C28 60 34 78 42 88" fill="none" stroke="#f4707c" stroke-width="6" stroke-linecap="round"/><g fill="#ffd766"><ellipse cx="50" cy="54" rx="2.4" ry="3.6"/><ellipse cx="72" cy="52" rx="2.4" ry="3.6"/><ellipse cx="60" cy="70" rx="2.4" ry="3.6"/><ellipse cx="82" cy="68" rx="2.4" ry="3.6"/><ellipse cx="50" cy="86" rx="2.4" ry="3.6"/><ellipse cx="71" cy="86" rx="2.4" ry="3.6"/></g><path d="M60 40L36 42L46 30L34 18L54 22L60 6L66 22L86 18L74 30L84 42Z" fill="#4f9a42"/>`,
    // cookie
    `<circle cx="60" cy="60" r="48" fill="#c98744"/><circle cx="57" cy="56" r="43" fill="#dfa35c"/><g fill="#4b2415"><circle cx="42" cy="42" r="7"/><circle cx="72" cy="36" r="6"/><circle cx="84" cy="62" r="7"/><circle cx="54" cy="66" r="8"/><circle cx="36" cy="78" r="5"/><circle cx="70" cy="88" r="7"/></g>`,
    // tomato slice
    `<circle cx="60" cy="60" r="50" fill="#c8202f"/><circle cx="60" cy="60" r="44" fill="#ee5a4c"/><g fill="#f79a6b">${seg}</g><g fill="#ffe39a"><circle cx="60" cy="32" r="2.6"/><circle cx="86" cy="51" r="2.6"/><circle cx="77" cy="82" r="2.6"/><circle cx="43" cy="82" r="2.6"/><circle cx="34" cy="51" r="2.6"/></g>`,
    // half an egg
    `<path d="M60 8C88 8 104 48 104 72C104 98 84 112 60 112C36 112 16 98 16 72C16 48 32 8 60 8Z" fill="#fffdf6"/><path d="M98 60C102 88 84 106 58 107C84 114 104 98 104 72Z" fill="#e6ddd0"/><circle cx="60" cy="72" r="23" fill="#f5ae1d"/><circle cx="53" cy="65" r="8" fill="#ffd466"/>`,
  ];
  // Skin, its shadow, nail, sleeve, sleeve stripe
  const PEOPLE = [
    ['#8a5433', '#653a21', '#d9a98b', '#ffc928', '#fff3c4'],
    ['#f2c5a0', '#cf9468', '#ffe6d6', '#3f7fc0', '#d8e9f8'],
    ['#5b3522', '#3c2114', '#b98468', '#5cc9a0', '#e2f7ee'],
    ['#d39a6a', '#a96f42', '#f4d3b6', '#fffafa', '#3f7fc0'],
  ];

  function arm([skin, shadow, nail, sleeve, stripe]) {
    const fingers = [['M115 146C121 122 122 104 119 90', 17], ['M100 138C103 104 105 80 103 60', 20], ['M81 134C79 98 81 68 85 46', 21], ['M63 142C55 110 57 82 66 62', 21]];
    const tips = [[119, 87, 5], [103, 56, 6], [85, 42, 6], [67, 58, 6]];
    const line = (d, w) => `<path d="${d}" stroke="${shadow}" stroke-width="${w + 4}"/><path d="${d}" stroke="${skin}" stroke-width="${w}"/>`;
    const palm = 'M52 232C42 192 44 156 55 136C76 122 106 124 122 142C128 168 126 200 116 232Z';
    return `<svg class="arm" viewBox="0 0 170 460">
      <path d="M44 460C46 360 50 290 54 222H114C118 290 124 360 128 460Z" fill="${skin}"/>
      <path d="M100 222H114C118 290 124 360 128 460H108C108 370 106 290 100 222Z" fill="${shadow}" opacity=".45"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${line('M58 200C32 178 20 146 32 112', 22)}
        ${fingers.map(f => line(...f)).join('')}
        <path d="${palm}" fill="${skin}"/>
        <path d="M112 146C120 170 118 204 110 230" stroke="${shadow}" stroke-width="7" opacity=".4"/>
        <path d="M60 104l9-2M78 92l10 0M98 98l10 1" stroke="${shadow}" stroke-width="2" opacity=".7"/>
      </g>
      <g fill="${nail}">${tips.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * .85}" ry="${r}"/>`).join('')}<ellipse cx="33" cy="109" rx="5" ry="6.5" transform="rotate(14 33 109)"/></g>
      <path d="M30 460L38 318H132L142 460Z" fill="${sleeve}"/>
      <path d="M36 350H134M34 390H137M32 430H140" stroke="${stripe}" stroke-width="9"/>
      <path d="M36 304H134V328H36Z" fill="${sleeve}" stroke="${stripe}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M112 304H134L142 460H118Z" fill="#3b0a12" opacity=".14"/>
    </svg>`;
  }

  const wait = ms => new Promise(r => setTimeout(r, ms));
  let next = 2, person = 0;
  const spots = [...document.querySelectorAll('.serving')];
  const dish = (spot, i) => { spot.innerHTML = `<svg class="food" viewBox="0 0 120 120">${FOOD[i]}</svg>`; };
  spots.forEach(dish);

  // Slides things between the table and off the edge.
  const slide = (things, inwards, duration) => Promise.all(things.map(el => el.animate(
    [{ translate: '0 22rem' }, { translate: '0 0' }],
    { duration: Motion.still ? 0 : duration, direction: inwards ? 'normal' : 'reverse', easing: 'cubic-bezier(.35, 0, .2, 1)', fill: 'both' }).finished));

  async function swap(spot) {
    const reach = () => { spot.insertAdjacentHTML('beforeend', arm(PEOPLE[person++ % PEOPLE.length])); return spot.lastElementChild; };
    const food = spot.querySelector('.food');
    let hand = reach();
    await slide([hand], true, 1100);
    await wait(250);
    await slide([hand, food], false, 1000);
    dish(spot, next++ % FOOD.length);
    hand = reach();
    await slide([hand, spot.querySelector('.food')], true, 1200);
    await wait(300);
    await slide([hand], false, 1000);
    hand.remove();
    spot.querySelector('.food').getAnimations().forEach(a => a.cancel());
  }

  (async () => {
    await wait(3000);
    for (let i = 0; ; i++) {
      const spot = spots[i % spots.length];
      if (!Motion.still && !document.hidden && getComputedStyle(spot).display !== 'none') await swap(spot);
      await wait(3500);
    }
  })();
})();
