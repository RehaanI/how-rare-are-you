// Run: node --test
const test = require('node:test');
const assert = require('node:assert');
const { WORLD, QUESTIONS, countLike } = require('./rarity.js');

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('skipping everything matches the whole world', () => {
  near(countLike({}), WORLD, 1);
  assert.strictEqual(WORLD, 8300678382); // UN total for 2026
});

test("each question's options add back up to everyone it applies to", () => {
  for (const q of QUESTIONS) {
    // Two buttons can mean the same answer, so count each answer once.
    const sum = [...new Set(q.options.map(o => o.id))].reduce((s, id) => s + countLike({ [q.id]: id }), 0);
    // A height answer only makes sense for adults, so its options add up to adults.
    const everyone = q.id === 'height' ? WORLD - countLike({ age: 'u20' }) : WORLD;
    near(sum / everyone, 1, 0.001);
  }
});

test('hair and eye colour use linked figures, not a plain product', () => {
  const joint = countLike({ hair: 'blond', eyes: 'blue' }) / WORLD;
  near(joint, 0.02 * (94 / 127), 1e-6);
  const eyes = QUESTIONS.find(q => q.id === 'eyes');
  for (const o of eyes.options) assert.ok(countLike({ hair: 'black', eyes: o.id }) > 0);
});

test('height and colour blindness depend on sex', () => {
  const share = (sex, extra) => countLike({ sex, age: '20', ...extra }) / countLike({ sex, age: '20' });
  assert.ok(share('m', { height: '180' }) > 20 * share('f', { height: '180' }));
  near(share('m', { cvd: 'yes' }), 0.05, 1e-9);
  near(share('f', { cvd: 'yes' }), 0.004, 1e-9);
});

test('another answer never makes you more common', () => {
  const answers = {};
  let last = WORLD;
  for (const q of QUESTIONS) {
    answers[q.id] = q.options.at(-1).id;
    const n = countLike(answers);
    assert.ok(n > 0 && n <= last);
    last = n;
  }
});
