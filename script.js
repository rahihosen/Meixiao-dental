(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Close the mobile menu after choosing a link
  $$('.links a').forEach(a => a.addEventListener('click', () => { $('#menu').checked = false; }));

  // Scroll progress bar and process line
  const bar = $('.progress');
  const steps = $('.steps');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    const r = steps.getBoundingClientRect();
    const done = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .45)));
    $$('li', steps).forEach((li, i) => li.classList.toggle('lit', done > i / 4));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal blocks as they scroll into view
  if (!calm && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }), { threshold: .12 });
    $$('.head, .card, .path, .steps li, .panel, .compare, .planner, .form, details, .proof li').forEach(el => {
      el.style.setProperty('--delay', `${[...el.parentElement.children].indexOf(el) % 4 * 90}ms`);
      el.classList.add('reveal');
      // Drop the classes afterwards so hover effects keep their own timing
      el.addEventListener('animationend', ev => { if (ev.target === el) el.classList.remove('reveal', 'in'); });
      seen.observe(el);
    });
  }

  // Light that follows the pointer on cards
  $$('.card, .path').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - r.left}px`);
    card.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));

  // Headline word and case ticket: each runs once, then rests
  const word = $('.swap');
  const track = $$('.track li');
  if (!calm) {
    const words = ['crowns', 'bridges', 'implant work', 'dentures', 'restorations'];
    word.textContent = words[0];
    words.slice(1).forEach((w, i) => setTimeout(() => {
      word.textContent = w;
      word.classList.remove('flip');
      void word.offsetWidth; // restart the animation
      word.classList.add('flip');
    }, (i + 1) * 1100));

    const stage = n => track.forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
    stage(0);
    [1, 2, 3, 4].forEach(n => setTimeout(() => stage(n), n * 1400));
  }

  // Pause button for the moving strip
  const pause = $('.pause');
  pause.addEventListener('click', () => {
    const paused = $('.marquee').classList.toggle('paused');
    pause.setAttribute('aria-pressed', paused);
    pause.textContent = paused ? 'Play' : 'Pause';
  });

  // Design / finished comparison slider
  const range = $('#reveal-range');
  range.addEventListener('input', () => $('.compare-stage').style.setProperty('--split', `${range.value}%`));

  // Case builder
  const planner = $('.planner');
  const picked = new Set();
  const jaws = {
    upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
    lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]
  };
  Object.entries(jaws).forEach(([jaw, teeth]) => {
    const row = $(`[data-jaw="${jaw}"]`);
    teeth.forEach((n, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tooth';
      b.textContent = n;
      b.setAttribute('aria-label', `Tooth ${n}`);
      b.setAttribute('aria-pressed', 'false');
      // Curve the row so it reads as a dental arch
      const curve = Math.pow((i - 7.5) / 7.5, 2) * 26;
      b.style.setProperty('--curve', `${jaw === 'upper' ? curve : -curve}px`);
      b.addEventListener('click', () => {
        picked.has(n) ? picked.delete(n) : picked.add(n);
        b.setAttribute('aria-pressed', picked.has(n));
        summarise();
      });
      row.append(b);
    });
  });

  const chosen = name => $(`input[name="${name}"]:checked`, planner).value;
  const summary = $('#summary');
  const use = $('#use-plan');
  function summarise() {
    const teeth = [...picked].sort((a, b) => a - b);
    use.disabled = !teeth.length;
    summary.textContent = teeth.length
      ? `${chosen('plan-type')}, shade ${chosen('plan-shade')}, ${teeth.length === 1 ? 'tooth' : 'teeth'} ${teeth.join(', ')}`
      : 'Select at least one tooth to begin.';
  }
  planner.addEventListener('change', summarise);
  $('#clear-plan').addEventListener('click', () => {
    picked.clear();
    $$('.tooth', planner).forEach(b => b.setAttribute('aria-pressed', 'false'));
    summarise();
  });
  use.addEventListener('click', () => {
    const form = $('.form');
    form.elements.Service.value = chosen('plan-type');
    form.elements.Message.value = `Case outline: ${summary.textContent}`;
    $('#quote').scrollIntoView();
    form.elements.Name.focus({ preventScroll: true });
  });
  planner.hidden = false;
  $('.planner-off').remove();
  summarise();
})();
