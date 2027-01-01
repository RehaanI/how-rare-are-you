// A turning globe of dots. Globe.show(share) keeps that share of the dots lit; at least one always is.
(() => {
  // Hand-drawn coastlines, [longitude, latitude].
  // shortcut: accurate to a few degrees, swap in Natural Earth data if the dots ever get finer.
  const LAND = [
    [-168,66,-156,71,-125,70,-95,72,-82,68,-94,60,-92,57,-82,53,-79,52,-78,62,-70,61,-64,59,-56,52,-66,49,-61,46,-70,43,-74,40,-76,35,-81,31,-80,25,-83,29,-90,30,-97,27,-97,21,-94,18,-90,21,-87,21,-88,16,-83,15,-83,10,-78,9,-80,7,-85,10,-92,14,-97,16,-105,20,-109,25,-113,31,-110,24,-115,30,-118,34,-124,40,-124,48,-132,55,-140,60,-152,59,-162,55,-158,59,-166,62],
    [-55,82,-30,83,-20,76,-24,70,-40,65,-44,60,-52,65,-55,70,-68,76],
    [-90,73,-80,73,-62,66,-72,63,-78,68],
    [-78,8,-72,12,-62,10,-52,5,-50,0,-44,-3,-35,-6,-39,-14,-41,-22,-48,-26,-54,-34,-58,-35,-57,-38,-62,-39,-65,-43,-68,-50,-66,-55,-72,-53,-75,-48,-73,-38,-71,-30,-70,-18,-76,-14,-81,-6,-80,0,-77,4],
    [-6,35,10,37,11,33,20,31,32,31,37,21,43,12,51,12,47,4,40,-4,40,-15,35,-20,33,-27,27,-34,18,-34,12,-17,13,-8,9,-1,9,4,4,6,-8,4,-13,8,-17,14,-17,21,-10,30],
    [49,-12,50,-16,47,-25,44,-24,44,-17],
    [-9,37,-9,43,-2,43,-4,48,2,51,8,54,9,57,11,54,20,55,24,59,29,60,22,60,21,63,25,65,22,66,17,62,16,57,12,56,5,59,5,62,14,68,25,71,41,67,44,68,60,69,70,73,90,75,105,78,113,74,140,73,160,70,180,69,178,64,170,60,163,58,157,51,156,58,163,62,150,59,137,54,140,48,131,43,128,39,129,35,126,35,125,40,118,39,122,37,119,34,122,30,117,23,108,21,109,12,105,9,101,13,103,2,99,8,98,16,94,16,91,22,87,21,80,15,80,10,77,8,73,17,70,21,66,25,57,26,50,30,52,24,56,25,59,22,52,16,43,13,39,21,35,28,34,31,36,36,27,37,27,40,40,41,37,45,29,45,28,41,23,40,23,37,19,42,13,45,18,40,16,38,10,44,3,43,0,40,-5,36],
    [-5,50,1,51,0,54,-2,58,-6,58,-3,54], [-10,52,-6,52,-6,55,-9,54], [-24,65,-15,66,-14,64,-20,63],
    [130,31,136,34,141,36,142,40,145,43,142,46,139,41,136,37,130,34],
    [109,1,117,7,119,5,116,-4,110,-3], [95,6,104,-2,106,-6,102,-5], [105,-6,114,-7,115,-9,106,-8],
    [119,1,125,1,122,-5,119,-4], [120,18,122,18,126,8,122,7,120,14], [131,-1,141,-3,151,-10,143,-9,138,-8], [80,10,82,7,80,6],
    [114,-22,122,-18,130,-12,136,-12,136,-16,140,-17,142,-11,146,-19,153,-26,150,-37,140,-38,135,-34,130,-32,118,-35,115,-34],
    [173,-35,178,-38,174,-41,167,-46,171,-46,173,-41],
  ];
  const COLOURS = ['#ffc928', '#ffffff', '#8fe3c0', '#ffb3d1', '#8fd0ff'];
  const TILT = 0.35;
  // Meat colour for each doneness step in app.js, well done first. The last one is a cow.
  const MEAT = [[92, 48, 28], [138, 74, 48], [180, 82, 72], [212, 74, 86], [226, 48, 74], [122, 42, 118], [255, 255, 255]];
  const COW = MEAT.length - 1;

  const inside = (lon, lat, p) => {
    let hit = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if ((p[i + 1] > lat) !== (p[j + 1] > lat)
        && lon < (p[j] - p[i]) * (lat - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit;
    }
    return hit;
  };

  // Even spread over the sphere, keeping the points that fall on land.
  const dots = [];
  const N = 10500;
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + 0.5) / N;
    const lat = Math.asin(y);
    const lon = (i * 2.399963229728653) % (2 * Math.PI) - Math.PI;
    if (LAND.some(p => inside(lon * 180 / Math.PI, lat * 180 / Math.PI, p))) {
      dots.push({ y, r: Math.cos(lat), lon, on: 1, colour: COLOURS[dots.length * 7 % COLOURS.length] });
    }
  }
  // Shuffled so dots go dark all over the globe. The first one is you and never goes dark.
  for (let i = dots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [dots[i], dots[j]] = [dots[j], dots[i]];
  }
  const seen = dots.findIndex(d => d.y > -0.5 && d.y < 0.25);
  [dots[0], dots[seen]] = [dots[seen], dots[0]]; // phones only show the lower half of the globe
  dots[0].colour = COLOURS[0];

  const canvas = document.getElementById('globe');
  const ctx = canvas.getContext('2d');
  let size = 0, lit = dots.length, level = 0, meat = [...MEAT[0]], char = 1, spin = 0, goal = 0, drop = 0, facing = false, frame = 0, last = 0, pace = 16, lite = false;
  let turn = -0.3; // longitude facing the viewer

  function draw(now) {
    frame = 0;
    const gap = now - last;
    if (gap < 10 && !Motion.still) return wake(); // fast screens don't need every frame
    // On a device that can't keep up, draw fewer pixels and drop the extras.
    if (gap < 250) pace += (gap - pace) * 0.03;
    if (pace > 26 && !lite) {
      lite = true;
      document.documentElement.classList.add('lite');
      resize();
    }
    const dt = Math.min(50, gap);
    last = now;
    if (facing) {
      turn += (goal + (Motion.still ? 0 : Math.sin(now / 900) * 0.12) - turn) * (Motion.still ? 1 : Math.min(1, dt / 450));
      if (Motion.still) drop = 0;
      else if (Math.abs(goal - turn) < 0.4) drop *= Math.exp(-dt / 110); // the flag lands once you're in view
    } else if (!Motion.still) { turn += dt * (0.00045 + spin); spin *= Math.exp(-dt / 700); }

    const c = size / 2, R = c * 0.97, cosT = Math.cos(TILT), sinT = Math.sin(TILT);
    ctx.clearRect(0, 0, size, size);
    const ease = Motion.still ? 1 : Math.min(1, dt / 350);
    meat = meat.map((v, i) => v + (MEAT[level][i] - v) * ease);
    char += (Math.max(0, 1 - level / 4) - char) * ease;
    ctx.save();
    ctx.fillStyle = `rgb(${meat})`;
    ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fill(); ctx.clip();
    ctx.strokeStyle = `rgba(30,10,5,${char * 0.45})`; // grill marks, gone once it's rare
    ctx.lineWidth = R * 0.09;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(c + (k * 0.42 - 0.5) * R, c + R);
      ctx.lineTo(c + (k * 0.42 + 0.5) * R, c - R);
      ctx.stroke();
    }
    ctx.restore();

    const dot = (d, radius, colour, lift = 1) => {
      const x = d.r * Math.sin(d.lon - turn), z = d.r * Math.cos(d.lon - turn);
      const depth = z * cosT + d.y * sinT;
      if (depth < 0.04) return;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(c + x * R * lift, c - (d.y * cosT - z * sinT) * R * lift, radius * (0.45 + 0.55 * depth), 0, 7);
      ctx.fill();
    };
    const base = R * 0.0115;
    for (let i = dots.length - 1; i > 0; i--) {
      const d = dots[i], want = i < lit ? 1 : 0;
      d.on = Motion.still ? want : d.on + (want - d.on) * Math.min(1, dt / (150 + i % 13 * 60));
      if (d.on < 0.5) level === COW ? dot(d, base * 1.9, '#221418') : dot(d, base * 0.5, 'rgba(30,5,10,.4)');
      if (d.on > 0.05) dot(d, base * (d.on + (1 - d.on) * d.on * 3), d.colour, 1 + (1 - d.on) * 0.3); // swells and flies off as it goes
    }
    dot(dots[0], base, dots[0].colour);
    if (facing && drop < 0.98) flag(dots[0], c, R, cosT, sinT);

    if (!Motion.still) wake();
  }
  // A cocktail-stick flag marking your spot.
  function flag(d, c, R, cosT, sinT) {
    const z = d.r * Math.cos(d.lon - turn);
    if (z * cosT + d.y * sinT < 0.1) return;
    const x = c + d.r * Math.sin(d.lon - turn) * R, y = c - (d.y * cosT - z * sinT) * R - drop * R * 1.5;
    const top = y - R * 0.34, h = R * 0.17, w = R * 0.36;
    ctx.strokeStyle = '#3b0a12';
    ctx.lineWidth = R * 0.016;
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.stroke();
    ctx.fillStyle = '#ffc928';
    ctx.beginPath();
    ctx.moveTo(x, top); ctx.lineTo(x + w, top); ctx.lineTo(x + w * 0.84, top + h / 2); ctx.lineTo(x + w, top + h); ctx.lineTo(x, top + h);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b0a12';
    ctx.font = `${h * 0.72}px Shrikhand, Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('You', x + w * 0.42, top + h * 0.53);
  }
  function wake() { if (!frame) frame = requestAnimationFrame(draw); }

  function resize() {
    const px = Math.min(lite ? 450 : 900, canvas.clientWidth * Math.min(2, devicePixelRatio));
    if (Math.round(px) === size) return;
    size = canvas.width = canvas.height = Math.round(px);
    wake();
  }
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('pointerdown', () => { spin = 0.012; }); // poke it and it spins

  window.Globe = {
    wake,
    show(share, step, faceYou = false) {
      level = step;
      lit = Math.max(1, Math.round(share * dots.length));
      if (faceYou) {
        // Two full spins, then stop on your dot.
        const gap = Math.atan2(Math.sin(dots[0].lon - turn), Math.cos(dots[0].lon - turn));
        goal = turn + gap + 4 * Math.PI;
        drop = 1;
      } else spin = 0.004;
      facing = faceYou;
      wake();
    },
  };
})();
