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

  const HANDS = { right: 0.8007, left: 0.106, mixed: 0.0933 };
  // National figures weighted by population, 119 countries.
  const BLOOD = { 'O+': 0.3743, 'A+': 0.2707, 'B+': 0.2316, 'AB+': 0.0614, 'O-': 0.0265, 'A-': 0.0202, 'B-': 0.0115, 'AB-': 0.0038 };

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
      { id: 'f', label: 'Female', trait: 'being female' },
      { id: 'm', label: 'Male', trait: 'being male' } ] },
    { id: 'age', text: 'How old are you?', options: [
      { id: 'u20', label: 'Under 20', trait: 'being under 20' },
      { id: '20', label: '20 to 34', trait: 'being 20 to 34' },
      { id: '35', label: '35 to 49', trait: 'being 35 to 49' },
      { id: '50', label: '50 to 64', trait: 'being 50 to 64' },
      { id: '65', label: '65 or over', trait: 'being 65 or over' } ] },
    { id: 'height', text: 'How tall are you?', options: [
      { id: '0', label: 'Under 150 cm', note: 'under 4′11″', trait: 'being an adult under 150 cm' },
      { id: '150', label: '150 to 159 cm', note: '4′11″ to 5′2″', trait: 'being an adult of 150 to 159 cm' },
      { id: '160', label: '160 to 169 cm', note: '5′3″ to 5′6″', trait: 'being an adult of 160 to 169 cm' },
      { id: '170', label: '170 to 179 cm', note: '5′7″ to 5′10″', trait: 'being an adult of 170 to 179 cm' },
      { id: '180', label: '180 to 189 cm', note: '5′11″ to 6′2″', trait: 'being an adult of 180 to 189 cm' },
      { id: '190', label: '190 cm or over', note: '6′3″ and up', trait: 'being 190 cm or over' } ] },
    { id: 'hands', text: 'Which hand do you use?', options: [
      { id: 'right', label: 'Right', trait: 'being right-handed' },
      { id: 'left', label: 'Left', trait: 'being left-handed' },
      { id: 'mixed', label: 'It depends on the task', trait: 'being mixed-handed' } ] },
    { id: 'eyes', text: 'What colour are your eyes?', options: [
      { id: 'brown', label: 'Brown', swatch: '#5b3216', trait: 'brown eyes' },
      { id: 'blue', label: 'Blue or grey', swatch: '#6fa3cf', trait: 'blue or grey eyes' },
      { id: 'hazel', label: 'Hazel or amber', swatch: '#b0762a', trait: 'hazel or amber eyes' },
      { id: 'green', label: 'Green', swatch: '#6d9455', trait: 'green eyes' } ] },
    { id: 'hair', text: 'What’s your natural hair colour?', hint: 'If you’ve gone grey, pick what it was before.', options: [
      { id: 'black', label: 'Black', swatch: '#17110f', trait: 'black hair' },
      { id: 'brown', label: 'Brown', swatch: '#6b4226', trait: 'brown hair' },
      { id: 'blond', label: 'Blond', swatch: '#e6c36a', trait: 'blond hair' },
      { id: 'red', label: 'Red', swatch: '#c2502a', trait: 'red hair' } ] },
    { id: 'blood', text: 'What’s your blood type?', options:
      Object.keys(BLOOD).map(id => ({ id, label: id.replace('-', '−'), trait: `${id.replace('-', '−')} blood` })) },
    { id: 'cvd', text: 'Are you red-green colour blind?', options: [
      { id: 'no', label: 'No', trait: 'full colour vision' },
      { id: 'yes', label: 'Yes', trait: 'red-green colour blindness' } ] },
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
    return n * hairEyesShare(a.hair, a.eyes)
      * (a.hands ? HANDS[a.hands] : 1)
      * (a.blood ? BLOOD[a.blood] : 1);
  }

  const Rarity = { WORLD: countLike({}), QUESTIONS, countLike };
  if (typeof module !== 'undefined') module.exports = Rarity;
  else window.Rarity = Rarity;
})();
