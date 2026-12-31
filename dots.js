// Draws a number hidden in dots. The two dot colours differ only in red against green, and brightness and
// blueness vary at random, so with red-green colour blindness the number melts into the background.
window.drawDots = (canvas, number) => {
  const S = 440, ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = canvas.height = S;

  // Use the number as a stencil.
  ctx.font = `900 ${S * 0.62}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; // thickens the strokes so whole dots fit inside them
  ctx.strokeText(number, S / 2, S * 0.53);
  ctx.fillText(number, S / 2, S * 0.53);
  const stencil = ctx.getImageData(0, 0, S, S).data;
  ctx.clearRect(0, 0, S, S);

  const NUMBER = [0.68, 0.22, 0.08], REST = [0.27, 0.32, 0.09]; // linear light, 0 to 1
  const between = (lo, hi) => lo + Math.random() * (hi - lo);
  const screen = v => Math.round(255 * Math.min(1, v) ** (1 / 2.2));

  const dots = [];
  for (const [r, tries] of [[9, 1200], [7, 3000], [5, 7000], [3.2, 9000]]) {
    for (let i = 0; i < tries; i++) {
      const x = between(r, S - r), y = between(r, S - r);
      if (Math.hypot(x - S / 2, y - S / 2) > S / 2 - r) continue;
      if (dots.some(d => (d.x - x) ** 2 + (d.y - y) ** 2 < (d.r + r + 1) ** 2)) continue;
      dots.push({ x, y, r });
      const base = stencil[(Math.floor(y) * S + Math.floor(x)) * 4 + 3] > 127 ? NUMBER : REST;
      const light = between(0.55, 1.4), blue = between(0.5, 1.7);
      ctx.fillStyle = `rgb(${screen(base[0] * light)} ${screen(base[1] * light)} ${screen(base[2] * light * blue)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    }
  }
};
