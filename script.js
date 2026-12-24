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

  // The design window leans gently towards a mouse pointer
  const studio = $('.studio');
  if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const lean = (x, y) => { studio.style.setProperty('--ry', `${x * 7}deg`); studio.style.setProperty('--rx', `${y * -5}deg`); };
    $('.hero').addEventListener('pointermove', e => {
      const r = studio.getBoundingClientRect();
      const clamp = v => Math.max(-1, Math.min(1, v));
      lean(clamp((e.clientX - r.left - r.width / 2) / r.width), clamp((e.clientY - r.top - r.height / 2) / r.height));
    });
    $('.hero').addEventListener('pointerleave', () => lean(0, 0));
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
  const mouth = $('.mouth');
  const picked = new Set();
  const teeth = new Map();
  const jaws = {
    upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
    lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]
  };
  // Occlusal outlines in a 40 x 40 box: [width along the arch, depth, crown, groove]
  const shapes = {
    molar: [41, 43, 'M8 3Q20 7 32 3Q38 5 37 13Q34 20 37 27Q38 36 31 37Q20 33 9 37Q2 36 3 27Q6 20 3 13Q2 5 8 3Z', 'M11 20h18M20 11v18M13 13l4 4M27 13l-4 4M13 27l4-4M27 27l-4-4'],
    premolar: [33, 41, 'M20 3Q37 3 37 14Q33 20 37 26Q37 37 20 37Q3 37 3 26Q7 20 3 14Q3 3 20 3Z', 'M10 20Q20 25 30 20'],
    canine: [31, 38, 'M20 2Q37 11 37 24Q33 37 20 37Q7 37 3 24Q3 11 20 2Z', 'M11 22L20 14L29 22'],
    incisor: [30, 33, 'M5 8Q20 0 35 8Q39 14 34 28Q29 38 20 38Q11 38 6 28Q1 14 5 8Z', 'M9 13Q20 9 31 13']
  };
  const kind = n => ['incisor', 'incisor', 'canine', 'premolar', 'premolar', 'molar', 'molar', 'molar'][n % 10 - 1];

  Object.entries(jaws).forEach(([jaw, list]) => {
    const up = jaw === 'upper';
    // Walk half an ellipse and remember the distance travelled, so teeth sit side by side
    const path = Array.from({ length: 401 }, (_, i) => {
      const t = Math.PI * i / 400;
      return { x: 200 - 165 * Math.cos(t), y: up ? 242 - 205 * Math.sin(t) : 278 + 205 * Math.sin(t) };
    });
    const dist = [0];
    for (let i = 1; i < path.length; i++) dist.push(dist[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    const scale = dist[400] / list.reduce((sum, n) => sum + shapes[kind(n)][0], 0);
    let used = 0;
    list.forEach(n => {
      const [w, d, crown, groove] = shapes[kind(n)];
      const mid = (used + w / 2) * scale;
      used += w;
      const i = dist.findIndex(v => v >= mid);
      const a = path[Math.max(i - 3, 0)], c = path[Math.min(i + 3, 400)];
      let angle = Math.atan2(c.y - a.y, c.x - a.x) * 180 / Math.PI;
      if (!up) angle = -angle;
      const rotate = up ? angle : -angle;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tooth';
      b.setAttribute('aria-label', `Tooth ${n}`);
      b.setAttribute('aria-pressed', 'false');
      b.style.cssText = `left:${path[i].x / 4}%;top:${path[i].y / 5.2}%;width:${(w * scale - 3) / 4}%;height:${d / 5.2}%;--turn:${rotate}deg`;
      // Lower crowns are flipped so their outline faces the lips
      b.innerHTML = `<svg viewBox="0 0 40 40" preserveAspectRatio="none" aria-hidden="true"${up ? '' : ' class="flip-y"'}><path class="crown" d="${crown}"/><path class="groove" d="${groove}"/></svg><span>${n}</span>`;
      b.addEventListener('click', () => toggle(n));
      mouth.append(b);
      teeth.set(n, b);
    });
  });

  const chosen = name => $(`input[name="${name}"]:checked`, planner).value;
  const summary = $('#summary');
  const use = $('#use-plan');
  const chips = $('.picked');
  const sorted = () => [...picked].sort((a, b) => a - b);

  function toggle(n, on = !picked.has(n)) {
    on ? picked.add(n) : picked.delete(n);
    teeth.get(n).setAttribute('aria-pressed', on);
    summarise();
  }
  function summarise() {
    const list = sorted();
    const unit = list.length === 1 ? 'tooth' : 'teeth';
    use.disabled = !list.length;
    $('#count').textContent = list.length;
    $('#count-label').textContent = `${unit} selected`;
    summary.textContent = list.length
      ? `${chosen('plan-type')}, shade ${chosen('plan-shade')}, ${list.length} ${unit}`
      : 'Tap a tooth on the chart to begin.';
    chips.replaceChildren(...list.map(n => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${n} \u00d7`;
      b.setAttribute('aria-label', `Remove tooth ${n}`);
      b.addEventListener('click', () => { toggle(n, false); teeth.get(n).focus(); });
      li.append(b);
      return li;
    }));
    $$('[data-arch]').forEach(b => b.setAttribute('aria-pressed', jaws[b.dataset.arch].every(n => picked.has(n))));
  }
  $$('[data-arch]').forEach(b => b.addEventListener('click', () => {
    const list = jaws[b.dataset.arch];
    const on = !list.every(n => picked.has(n));
    list.forEach(n => toggle(n, on));
  }));
  planner.addEventListener('change', summarise);
  $('#clear-plan').addEventListener('click', () => [...picked].forEach(n => toggle(n, false)));
  use.addEventListener('click', () => {
    const form = $('.form');
    form.elements.Service.value = chosen('plan-type');
    form.elements.Message.value = `Case outline: ${summary.textContent} (${sorted().join(', ')})`;
    $('#quote').scrollIntoView();
    form.elements.Name.focus({ preventScroll: true });
  });
  planner.hidden = false;
  $('.planner-off').remove();
  summarise();
})();
