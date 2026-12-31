// Animation on or off: follows the visitor's system setting until they use the switch.
(() => {
  let saved = null;
  try { saved = localStorage.getItem('motion'); } catch {} // storage can be blocked
  let on = saved ? saved === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apply = () => document.documentElement.classList.toggle('motion', on);
  apply();
  window.Motion = {
    get still() { return !on; },
    toggle() {
      on = !on;
      try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch {}
      apply();
    },
  };
})();
