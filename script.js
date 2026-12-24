(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Mobile menu
  const header = $('.header');
  const menuBtn = $('.menu-btn');
  const setMenu = open => {
    header.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    $$('main, footer, .dock').forEach(el => { el.inert = open; });
  };
  menuBtn.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  $$('.links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 1081px)').addEventListener('change', () => setMenu(false));

  // Header shadow and the mobile action bar
  const dock = $('.dock');
  const onScroll = () => {
    header.classList.toggle('stuck', scrollY > 8);
    const quote = $('#quote').getBoundingClientRect();
    dock.classList.toggle('show', scrollY > innerHeight * .7 && quote.top > innerHeight * .6);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hero lens: the design view follows the pointer across the crown
  const lens = $('[data-lens]');
  const aim = e => {
    const r = lens.getBoundingClientRect();
    lens.style.setProperty('--x', `${(e.clientX - r.left) / r.width * 100}%`);
    lens.style.setProperty('--y', `${(e.clientY - r.top) / r.height * 100}%`);
  };
  lens.addEventListener('pointermove', aim);
  lens.addEventListener('pointerdown', aim);
  const heroCad = $('#hero-cad');
  heroCad.addEventListener('click', () => {
    const on = lens.classList.toggle('full');
    heroCad.setAttribute('aria-pressed', on);
    heroCad.textContent = on ? 'Show finished crown' : 'Show full design view';
  });

  // Hero background: drifting scan points that link up like a design mesh
  const hero = $('.hero');
  const canvas = $('.fx-points');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dots = [], frame = 0, visible = true, mouse = null;
  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * ratio; canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    dots = Array.from({ length: Math.min(90, Math.round(w * h / 14000)) }, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
      r: Math.random() * 1.6 + .8, gold: i % 3 === 0
    }));
    paint();
  };
  const link = (a, b, reach, rgb) => {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d >= reach) return;
    ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / reach) * .4})`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  function paint() {
    ctx.clearRect(0, 0, w, h);
    dots.forEach((p, i) => {
      for (let k = i + 1; k < dots.length; k++) link(p, dots[k], 120, '157, 180, 255');
      if (mouse) link(p, mouse, 190, '243, 217, 159');
      ctx.fillStyle = p.gold ? 'rgba(243, 217, 159, .85)' : 'rgba(157, 180, 255, .7)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    });
  }
  const tick = () => {
    dots.forEach(p => {
      p.x = (p.x + p.vx + w) % w;
      p.y = (p.y + p.vy + h) % h;
    });
    paint();
    frame = requestAnimationFrame(tick);
  };
  // run only while the hero is on screen and the visitor has not asked for less motion
  const run = () => {
    cancelAnimationFrame(frame);
    hero.classList.toggle('paused', !visible);
    if (visible && !calm) frame = requestAnimationFrame(tick);
  };
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  hero.addEventListener('pointerleave', () => { mouse = null; });
  new ResizeObserver(() => { if (canvas.clientWidth !== w || canvas.clientHeight !== h) size(); }).observe(canvas);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
  size();
  run();

  // Gallery: design view on demand, and "Request this" fills the form
  $$('.flip').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', b.closest('.piece').classList.toggle('show-cad'));
  }));
  $$('[data-service]').forEach(a => a.addEventListener('click', () => { $('.form').elements.Service.value = a.dataset.service; }));

  // Comparison slider and its subjects
  const compare = $('.compare');
  const range = $('#reveal-range');
  range.addEventListener('input', () => compare.style.setProperty('--split', `${range.value}%`));
  $$('[data-compare]').forEach(b => b.addEventListener('click', () => {
    const name = b.dataset.compare;
    $('#cmp-solid').src = `assets/img/${name}.webp`;
    $('#cmp-cad').src = `assets/img/${name}-cad.webp`;
    $$('[data-compare]').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));

  // Production journey: the picture follows the step being read
  const shots = $$('.journey-stage img');
  const steps = $$('.steps li');
  if ('IntersectionObserver' in window) {
    const reading = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      const n = Number(e.target.dataset.step);
      shots.forEach((img, i) => img.classList.toggle('on', i === n));
      steps.forEach((li, i) => li.classList.toggle('on', i <= n));
    }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(li => reading.observe(li));
  }

  // Material tabs, with arrow-key support
  const tabs = $$('[role="tab"]');
  const pick = tab => tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = tabs[(to + tabs.length) % tabs.length];
      pick(next);
      next.focus();
    });
  });
  pick(tabs[0]);

  // Quote form feedback. The browser still submits it to the visitor's email app.
  const quoteForm = $('.form');
  quoteForm.addEventListener('invalid', e => {
    const field = e.target;
    field.setAttribute('aria-invalid', 'true');
    const label = field.closest('label');
    let msg = $('.error', label);
    if (!msg) { msg = document.createElement('span'); msg.className = 'error'; label.append(msg); }
    msg.textContent = field.validity.typeMismatch ? 'Enter a valid email address.' : 'This field is required.';
  }, true);
  quoteForm.addEventListener('input', e => {
    if (!e.target.validity.valid) return;
    e.target.removeAttribute('aria-invalid');
    $('.error', e.target.closest('label'))?.remove();
  });
  quoteForm.addEventListener('submit', () => { $('.status').hidden = false; });
  $('#copy').addEventListener('click', async e => {
    const text = [...new FormData(quoteForm)].map(([k, v]) => `${k}: ${v}`).join('\n');
    try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; }
    catch { e.target.textContent = 'Copy is not available in this browser'; }
  });

  // Gentle reveal as sections arrive
  if (!calm && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }), { threshold: .08 });
    $$('.head, .piece, .audience > *, .explorer, .ledger li, .faqs, .form, .app, .compare, .statement, .index').forEach(el => {
      el.classList.add('reveal');
      el.addEventListener('animationend', ev => { if (ev.target === el) el.classList.remove('reveal', 'in'); });
      seen.observe(el);
    });
  }

  // Case builder
  const planner = $('.planner');
  const app = $('.app');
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
  app.hidden = false;
  $('.planner-off').remove();
  summarise();
})();
