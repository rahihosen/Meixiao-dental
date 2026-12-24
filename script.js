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

  // Hero: one crown goes from scan to finished restoration
  {
    const stage = $('.stage');
    const box = $('.flow');
    const canvas = $('canvas', box);
    const ctx = canvas.getContext('2d');
    const steps = $$('.flow-steps button');
    const text = $('.flow-text');
    const play = $('.flow-play');
    const SIZE = 1100;
    const DURATION = [3600, 4200, 4800, 5000];
    const TEXT = [
      'Your scan file or impression arrives.',
      'Margin, contacts and bite are designed in CAD.',
      'The crown is milled from a zirconia blank.',
      'Sintered, glazed and checked before dispatch.'
    ];
    const solid = $('img', box);
    const cad = new Image();
    cad.src = 'assets/img/crown-cad.webp';

    let step = 0, time = 0, last = 0, frame = 0, visible = true, playing = !calm, mouse = null;
    let points = [], margin = [], chips = [], matte, glazed, mesh, blank, milled = 0;

    const layer = () => Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const clamp = v => Math.max(0, Math.min(1, v));
    const ease = v => v < .5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2;

    // Scan points and the margin line are read from the shape of the crown itself
    const survey = () => {
      try {
        const probe = layer().getContext('2d', { willReadFrequently: true });
        probe.drawImage(solid, 0, 0, SIZE, SIZE);
        const data = probe.getImageData(0, 0, SIZE, SIZE).data;
        const inside = (x, y) => data[(y * SIZE + x) * 4 + 3] > 240;
        for (let y = 250; y < 880; y += 15) {
          for (let x = 220 + (y % 2) * 7; x < 880; x += 15) {
            if (inside(x, y)) points.push({ x: x + Math.random() * 6 - 3, y: y + Math.random() * 6 - 3, l: data[(y * SIZE + x) * 4] / 255 });
          }
        }
        for (let x = 262; x < 838; x += 6) {
          for (let y = 880; y > 300; y--) if (inside(x, y)) { margin.push({ x, y: y - 22 }); break; }
        }
      } catch (e) {
        // pages opened straight from disk cannot read pixels: use a plain outline
        points = [];
        for (let y = 320; y < 820; y += 17) {
          for (let x = 260; x < 840; x += 17) {
            if (((x - 548) / 290) ** 2 + ((y - 560) / 255) ** 2 < 1) points.push({ x, y, l: .7 });
          }
        }
        margin = Array.from({ length: 60 }, (_, i) => {
          const a = Math.PI * (1 - i / 59);
          return { x: 548 + Math.cos(a) * 270, y: 640 + Math.sin(a) * 165 };
        });
      }
      // unglazed zirconia looks flat and chalky; the soft shadow is darkened to suit the night stage
      const tone = (picture, chalk) => {
        const out = layer();
        const o = out.getContext('2d', { willReadFrequently: true });
        o.drawImage(picture, 0, 0, SIZE, SIZE);
        try {
          const image = o.getImageData(0, 0, SIZE, SIZE), d = image.data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 200) { d[i] = 3; d[i + 1] = 6; d[i + 2] = 20; }
            else if (chalk) [214, 210, 200].forEach((v, k) => { d[i + k] += (v - d[i + k]) * .62; });
          }
          o.putImageData(image, 0, 0);
        } catch (e) { /* opened from disk: keep the picture as it is */ }
        return out;
      };
      matte = tone(solid, true);
      glazed = tone(solid, false);
      mesh = tone(cad, false);
      blank = layer();
    };

    const fillBlank = () => {
      const b = blank.getContext('2d');
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, SIZE, SIZE);
      const g = b.createLinearGradient(200, 200, 900, 950);
      g.addColorStop(0, '#f4f0e6');
      g.addColorStop(1, '#a9a598');
      b.fillStyle = g;
      b.beginPath(); b.arc(550, 560, 395, 0, 7); b.fill();
      b.strokeStyle = 'rgba(255, 255, 255, .55)';
      b.lineWidth = 3;
      for (let r = 70; r < 395; r += 65) { b.beginPath(); b.arc(550, 560, r, 0, 7); b.stroke(); }
      milled = 0; chips = [];
    };

    // the cutter sweeps the blank row by row
    const ROWS = 8;
    const toolAt = p => {
      const s = Math.min(p * ROWS, ROWS - 1e-6), row = Math.floor(s), u = s - row;
      return { x: 140 + 820 * (row % 2 ? 1 - u : u), y: 215 + row * 100 + Math.sin(u * 14) * 10 };
    };

    const sweepLine = (at, vertical) => {
      ctx.save();
      ctx.strokeStyle = '#f3d99f';
      ctx.shadowColor = '#f3d99f';
      ctx.shadowBlur = 26;
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (vertical) { ctx.moveTo(at, 210); ctx.lineTo(at, 900); } else { ctx.moveTo(190, at); ctx.lineTo(910, at); }
      ctx.stroke();
      ctx.restore();
    };

    const drawPoints = (edge, alpha) => {
      points.forEach(p => {
        if (p.x > edge) return;
        const fresh = edge - p.x < 60;
        ctx.fillStyle = fresh ? `rgba(243, 217, 159, ${alpha})` : `rgba(165, 190, 255, ${alpha * (.3 + p.l * .7)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, fresh ? 5 : 3.4, 0, 7); ctx.fill();
      });
    };

    const drawMargin = p => {
      const n = Math.round(margin.length * p);
      if (n < 2) return;
      ctx.save();
      ctx.strokeStyle = '#f3d99f';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      margin.slice(0, n).forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q.x, q.y));
      ctx.stroke();
      ctx.restore();
      const tip = margin[n - 1];
      if (p < 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tip.x, tip.y, 9, 0, 7); ctx.fill(); }
    };

    const clipped = (x, y, w, h, draw) => {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      draw();
      ctx.restore();
    };

    const drawTool = (t, now) => {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(.32);
      const metal = ctx.createLinearGradient(-30, 0, 30, 0);
      metal.addColorStop(0, '#5d6785');
      metal.addColorStop(.45, '#eef1fa');
      metal.addColorStop(1, '#4a5270');
      ctx.fillStyle = metal;
      ctx.fillRect(-30, -330, 60, 150);
      ctx.fillRect(-13, -190, 26, 170);
      ctx.beginPath(); ctx.arc(0, -8, 24, 0, 7); ctx.fill();
      ctx.strokeStyle = '#39405c';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const o = ((now / 70 + i * 12) % 48) - 24;
        ctx.beginPath(); ctx.moveTo(o, -28); ctx.lineTo(o + 8, 12); ctx.stroke();
      }
      ctx.restore();
    };

    const glint = (x, y, k) => {
      if (k <= 0) return;
      const r = 52 * k;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(255, 250, 232, ${k})`;
      ctx.shadowColor = '#f3d99f';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      [[r, 0], [0, r], [-r, 0], [0, -r]].forEach(([px, py]) => ctx.quadraticCurveTo(0, 0, px, py));
      ctx.fill();
      ctx.restore();
    };

    const paint = (now = 0) => {
      const p = clamp(time / DURATION[step]);
      ctx.setTransform(canvas.width / SIZE, 0, 0, canvas.height / SIZE, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      steps.forEach((b, i) => b.firstElementChild.style.setProperty('--p', i < step ? 1 : i > step ? 0 : p));

      if (step === 0) {
        const edge = 200 + 760 * ease(clamp(p / .85));
        drawPoints(edge, 1);
        if (p < .85) sweepLine(edge, true);
      } else if (step === 1) {
        const edge = 240 + 860 * ease(clamp(p / .45));
        clipped(0, edge, SIZE, SIZE - edge, () => drawPoints(1000, .8));
        clipped(0, 0, SIZE, edge, () => ctx.drawImage(mesh, 0, 0));
        if (p < .45) sweepLine(edge, false);
        drawMargin(clamp((p - .5) / .38));
      } else if (step === 2) {
        const cut = clamp(p / .92);
        if (cut < milled) fillBlank();
        const b = blank.getContext('2d');
        b.globalCompositeOperation = 'destination-out';
        b.lineWidth = 150; b.lineCap = 'round';
        const span = Math.ceil((cut - milled) * 500);
        for (let i = 0; i < span; i++) {
          const from = toolAt(milled + (cut - milled) * i / span), to = toolAt(milled + (cut - milled) * (i + 1) / span);
          if (Math.abs(to.y - from.y) > 50) continue;
          b.beginPath(); b.moveTo(from.x, from.y); b.lineTo(to.x, to.y); b.stroke();
        }
        milled = cut;
        ctx.drawImage(matte, 0, 0);
        ctx.drawImage(blank, 0, 0);
        const t = toolAt(cut);
        if (cut < 1 && playing) {
          for (let i = 0; i < 3; i++) chips.push({ x: t.x, y: t.y, vx: Math.random() * 14 - 7, vy: -Math.random() * 9, life: 1 });
        }
        chips = chips.filter(c => c.life > 0);
        chips.forEach(c => {
          c.x += c.vx; c.y += c.vy; c.vy += .7; c.life -= .03;
          ctx.fillStyle = `rgba(246, 240, 224, ${c.life})`;
          ctx.fillRect(c.x, c.y, 8, 8);
        });
        if (cut < 1) drawTool(t, now);
      } else {
        const edge = 240 + 860 * ease(clamp(p / .42));
        clipped(0, edge, SIZE, SIZE - edge, () => ctx.drawImage(matte, 0, 0));
        clipped(0, 0, SIZE, edge, () => ctx.drawImage(glazed, 0, 0));
        if (p < .42) sweepLine(edge, false);
        [[335, 405, .46], [567, 450, .58], [760, 350, .7]].forEach(([x, y, at]) => glint(x, y, Math.sin(Math.PI * clamp((p - at) / .2))));
        // move across the finished crown to check it against its design
        if (mouse) {
          ctx.save();
          ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 170, 0, 7); ctx.clip();
          ctx.clearRect(0, 0, SIZE, SIZE);
          ctx.drawImage(mesh, 0, 0);
          ctx.restore();
          ctx.strokeStyle = '#f3d99f'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 170, 0, 7); ctx.stroke();
        }
      }
    };

    // show step i; when paused it is shown as completed
    const go = i => {
      step = i;
      time = playing ? 0 : DURATION[i];
      stage.dataset.stage = i;
      text.textContent = TEXT[i];
      steps.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
      if (i === 2 && matte) fillBlank();
      if (matte) paint();
    };

    const tick = now => {
      const passed = last ? Math.min(now - last, 60) : 0;
      last = now;
      time += passed;
      if (time >= DURATION[step]) go((step + 1) % 4);
      paint(now);
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      play.textContent = playing ? 'Pause' : 'Play process';
      if (matte && visible && playing) frame = requestAnimationFrame(tick);
    };

    const aim = e => {
      if (step !== 3) { mouse = null; return; }
      const r = canvas.getBoundingClientRect();
      mouse = { x: (e.clientX - r.left) / r.width * SIZE, y: (e.clientY - r.top) / r.height * SIZE };
      if (!playing) paint();
    };
    box.addEventListener('pointermove', aim);
    box.addEventListener('pointerdown', aim);
    box.addEventListener('pointerleave', () => { mouse = null; if (!playing && matte) paint(); });
    steps.forEach((b, i) => b.addEventListener('click', () => { go(i); run(); }));
    play.addEventListener('click', () => {
      playing = !playing;
      if (playing && time >= DURATION[step]) go(step === 3 ? 0 : step);
      run();
    });

    const ready = img => img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; });
    Promise.all([ready(solid), ready(cad)]).then(() => {
      survey();
      const size = () => {
        const side = Math.round(box.clientWidth * Math.min(devicePixelRatio || 1, 2));
        if (!side || side === canvas.width) return;
        canvas.width = canvas.height = side;
        paint();
      };
      new ResizeObserver(size).observe(box);
      size();
      box.classList.add('ready');
      go(calm ? 3 : 0);
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage);
      run();
    }).catch(() => { $('.flow-ui').hidden = true; });
  }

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
