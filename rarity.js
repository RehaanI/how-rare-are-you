// World figures and the maths. Sources are listed in index.html.
(() => {
  // People by sex and age, 2026 (UN World Population Prospects 2024, medium projection).
  const PEOPLE = {
    m: { u20: 1371102429, 20: 941607322, 35: 838152158, 50: 629098943, 65: 391551710 },
    f: { u20: 1294489520, 20: 888397807, 35: 811787328, 50: 645847183, 65: 488643982 },
  };

  // Adult height in cm. Means: NCD-RisC 2016. Spread: Jelenkovic 2016.
  const HEIGHT = { m: { mean: 171, sd: 7.59 }, f: { mean: 159, sd: 7.07 } };
  const BANDS = { 0: [0, 150], 150: [150, 160], 160: [160, 170], 170: [170, 180], 180: [180, 190], 190: [190, 300] };

  // Rough: men range from 4% to 8% by region, so 5% is a middle estimate.
  const COLOUR_BLIND = { m: 0.05, f: 0.004 };

  // Answers treated as unrelated to everything else. All but hands and religion are ballpark figures, for fun.
  const SIMPLE = {
    hands: { right: 0.8007, left: 0.106, mixed: 0.0933 },
    twin: { no: 0.976, fraternal: 0.016, identical: 0.008 },
    religion: { christian: 0.288, muslim: 0.256, none: 0.242, hindu: 0.149, buddhist: 0.041, other: 0.022, jewish: 0.002 }, // Pew, 2020
    elbow: { no: 0.99, yes: 0.01 },
    ears: { no: 0.85, yes: 0.15 },
    apple: { real: 0.06, clear: 0.80, dim: 0.10, nothing: 0.04 },
    sneeze: { no: 0.75, yes: 0.25 },
    birthday: { no: 1 - 9 / 1461, christmas: 4 / 1461, newyear: 4 / 1461, leap: 1 / 1461 },
  };

  // Rough worldwide estimates.
  const HAIR = { black: 0.80, brown: 0.17, blond: 0.02, red: 0.01 };
  const EYES = { brown: 0.76, blue: 0.12, hazel: 0.10, green: 0.02 };
  // Eye colour among blond and red-haired people (Snee 1974). Everyone else shares what is left of EYES.
  const EYES_BY_HAIR = {
    blond: { brown: 7 / 127, blue: 94 / 127, hazel: 10 / 127, green: 16 / 127 },
    red: { brown: 26 / 71, blue: 17 / 71, hazel: 14 / 71, green: 14 / 71 },
  };

  const QUESTIONS = [
    { id: 'sex', text: 'What sex were you born?', options: [
      { id: 'f', label: 'Female', trait: 'Female' },
      { id: 'm', label: 'Male', trait: 'Male' } ] },
    { id: 'age', text: 'How old are you?', options: [
      { id: 'u20', label: 'Under 20', trait: 'Under 20' },
      { id: '20', label: '20 to 34', trait: 'Aged 20 to 34' },
      { id: '35', label: '35 to 49', trait: 'Aged 35 to 49' },
      { id: '50', label: '50 to 64', trait: 'Aged 50 to 64' },
      { id: '65', label: '65 or over', trait: '65 or over' } ] },
    { id: 'elbow', text: 'Can you lick your own elbow?', hint: 'Go on, try. Nobody’s looking.', options: [
      { id: 'no', label: 'No, and it hurt', trait: 'Can’t lick own elbow' },
      { id: 'yes', label: 'Yes, I did it', trait: 'Can lick own elbow' } ] },
    { id: 'height', text: 'How tall are you?', options: [
      { id: '0', label: 'Under 150 cm', note: 'under 4′11″', trait: 'Under 150 cm tall' },
      { id: '150', label: '150 to 159 cm', note: '4′11″ to 5′2″', trait: '150 to 159 cm tall' },
      { id: '160', label: '160 to 169 cm', note: '5′3″ to 5′6″', trait: '160 to 169 cm tall' },
      { id: '170', label: '170 to 179 cm', note: '5′7″ to 5′10″', trait: '170 to 179 cm tall' },
      { id: '180', label: '180 to 189 cm', note: '5′11″ to 6′2″', trait: '180 to 189 cm tall' },
      { id: '190', label: '190 cm or over', note: '6′3″ and up', trait: '190 cm or taller' } ] },
    { id: 'hands', text: 'Which hand do you use?', options: [
      { id: 'right', label: 'Right', trait: 'Right-handed' },
      { id: 'left', label: 'Left', trait: 'Left-handed' },
      { id: 'mixed', label: 'It depends on the task', trait: 'Mixed-handed' } ] },
    { id: 'twin', text: 'Are you a twin?', options: [
      { id: 'no', label: 'No, just me', trait: 'Not a twin' },
      { id: 'fraternal', label: 'Yes, not identical', trait: 'Non-identical twin' },
      { id: 'identical', label: 'Yes, identical', trait: 'Identical twin' } ] },
    { id: 'religion', text: 'What’s your religion?', hint: 'Rather not say? Skip it.', options: [
      { id: 'christian', label: 'Christian', trait: 'Christian' },
      { id: 'muslim', label: 'Muslim', trait: 'Muslim' },
      { id: 'hindu', label: 'Hindu', trait: 'Hindu' },
      { id: 'buddhist', label: 'Buddhist', trait: 'Buddhist' },
      { id: 'jewish', label: 'Jewish', trait: 'Jewish' },
      { id: 'other', label: 'Another religion', trait: 'Another religion' },
      { id: 'none', label: 'No religion', trait: 'No religion' } ] },
    { id: 'eyes', text: 'What colour are your eyes?', options: [
      { id: 'brown', label: 'Brown', swatch: '#5b3216', trait: 'Brown eyes' },
      { id: 'blue', label: 'Blue or grey', swatch: '#6fa3cf', trait: 'Blue or grey eyes' },
      { id: 'hazel', label: 'Hazel or amber', swatch: '#b0762a', trait: 'Hazel or amber eyes' },
      { id: 'green', label: 'Green', swatch: '#6d9455', trait: 'Green eyes' } ] },
    { id: 'hair', text: 'What’s your natural hair colour?', hint: 'If you’ve gone grey, pick what it was before.', options: [
      { id: 'black', label: 'Black', swatch: '#17110f', trait: 'Black hair' },
      { id: 'brown', label: 'Brown', swatch: '#6b4226', trait: 'Brown hair' },
      { id: 'blond', label: 'Blond', swatch: '#e6c36a', trait: 'Blond hair' },
      { id: 'red', label: 'Red', swatch: '#c2502a', trait: 'Red hair' } ] },
    { id: 'ears', text: 'Can you wiggle your ears?', hint: 'Without using your hands.', options: [
      { id: 'no', label: 'No', trait: 'Ears don’t wiggle' },
      { id: 'yes', label: 'Yes', trait: 'Can wiggle ears' } ] },
    { id: 'cvd', text: 'What number is hiding in the dots?', hint: 'Already know you’re red-green colour blind? Pick “Just dots”.', dots: '74', options: [
      { id: 'yes', label: '21', trait: 'Red-green colour blindness' },
      { id: 'no', label: '74', trait: 'Full colour vision' },
      { id: 'yes', label: 'Just dots', trait: 'Red-green colour blindness' } ] },
    { id: 'apple', text: 'Close your eyes and picture an apple. What do you see?', options: [
      { id: 'real', label: 'It’s like a real apple', trait: 'Photo-real imagination' },
      { id: 'clear', label: 'A decent apple', trait: 'Pictures a decent apple' },
      { id: 'dim', label: 'A vague blob', trait: 'Pictures a vague blob' },
      { id: 'nothing', label: 'Nothing at all', trait: 'No mind’s eye' } ] },
    { id: 'sneeze', text: 'Does bright sunlight make you sneeze?', options: [
      { id: 'no', label: 'No', trait: 'Sunlight-proof nose' },
      { id: 'yes', label: 'Yes', trait: 'Sneezes at the sun' } ] },
    { id: 'birthday', text: 'Were you born on an awkward day?', options: [
      { id: 'no', label: 'No, a normal one', trait: 'Ordinary birthday' },
      { id: 'christmas', label: 'Christmas Day', trait: 'Born on Christmas Day' },
      { id: 'newyear', label: 'New Year’s Day', trait: 'Born on New Year’s Day' },
      { id: 'leap', label: '29 February', trait: 'Born on 29 February' } ] },
  ];

  // Share of a normal distribution below z (Zelen & Severo approximation, error under 1e-7).
  function below(z) {
    if (z < 0) return 1 - below(-z);
    const t = 1 / (1 + 0.2316419 * z);
    const poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return 1 - Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * poly;
  }

  function heightShare(sex, band) {
    const { mean, sd } = HEIGHT[sex];
    const [lo, hi] = BANDS[band];
    return below((hi - mean) / sd) - below((lo - mean) / sd);
  }

  function hairEyesShare(hair, eyes) {
    if (!eyes) return hair ? HAIR[hair] : 1;
    if (!hair) return EYES[eyes];
    if (EYES_BY_HAIR[hair]) return HAIR[hair] * EYES_BY_HAIR[hair][eyes];
    const taken = HAIR.blond * EYES_BY_HAIR.blond[eyes] + HAIR.red * EYES_BY_HAIR.red[eyes];
    return HAIR[hair] * (EYES[eyes] - taken) / (HAIR.black + HAIR.brown);
  }

  // How many people alive match these answers. A missing answer matches everyone.
  function countLike(a) {
    let n = 0;
    for (const sex of a.sex ? [a.sex] : ['m', 'f']) {
      for (const age of a.age ? [a.age] : Object.keys(PEOPLE[sex])) {
        if (a.height && age === 'u20') continue; // the height figures cover adults only
        n += PEOPLE[sex][age]
          * (a.height ? heightShare(sex, a.height) : 1)
          * (a.cvd ? (a.cvd === 'yes' ? COLOUR_BLIND[sex] : 1 - COLOUR_BLIND[sex]) : 1);
      }
    }
    for (const id in SIMPLE) if (a[id]) n *= SIMPLE[id][a[id]];
    return n * hairEyesShare(a.hair, a.eyes);
  }

  const Rarity = { WORLD: countLike({}), QUESTIONS, countLike };
  if (typeof module !== 'undefined') module.exports = Rarity;
  else window.Rarity = Rarity;
})();
