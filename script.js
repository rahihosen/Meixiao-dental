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
    const quote = $('#quote');
    dock?.classList.toggle('show', scrollY > innerHeight * .7 && (!quote || quote.getBoundingClientRect().top > innerHeight * .6));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hero background: a lower arch seen from above, wrapped around the headline.
  // The tooth being made in the frame is scanned, designed, milled and seated here too.
  const arch = $('.arch') && (() => {
    const hero = $('.hero');
    const copy = $('.hero-copy');
    const [base, live] = $$('.arch canvas');
    const CASES = [36, 46, 37, 47];
    // width and depth in millimetres, then cusps as [along, across, height]
    const KINDS = [
      [5.3, 6.2, [[-.45, 0, .4], [0, .05, .4], [.45, 0, .4]]],
      [5.7, 6.4, [[-.45, 0, .4], [0, .05, .4], [.45, 0, .4]]],
      [6.8, 7.6, [[0, .1, .75]]],
      [7, 7.8, [[0, .4, .7], [0, -.5, .35]]],
      [7.1, 8.4, [[0, .42, .65], [-.3, -.5, .4], [.3, -.5, .4]]],
      [11.2, 10.4, [[-.55, .45, .55], [.05, .5, .55], [.6, .35, .45], [-.45, -.5, .6], [.4, -.5, .6]]],
      [10.5, 10.2, [[-.45, .47, .6], [.45, .47, .6], [-.45, -.5, .6], [.45, -.5, .6]]],
      [10, 9.6, [[-.45, .45, .5], [.45, .45, .5], [-.4, -.5, .5], [.4, -.5, .5]]]
    ];
    const LEVELS = [.3, .42, .54, .66, .78, .9];
    const EDGE = 2.7;
    let teeth = [], marks = [], w = 0, h = 0, ratio = 1, narrow = false, state = [3, 1, 0], painted = 0, fading = 0;

    // contour lines of the chewing surface, one path per height
    const contours = (a, b, cusps) => {
      const N = 46, span = 1.06;
      const at = i => (i / N * 2 - 1) * span;
      const height = (u, v) => {
        const r = Math.abs(u) ** EDGE + Math.abs(v) ** EDGE;
        if (r >= 1) return 1 - r;
        return .5 * Math.sqrt(1 - r) + cusps.reduce((sum, [x, y, k]) => sum + k * Math.exp(-((u - x) ** 2 + (v - y) ** 2) / .075), 0) * Math.min(1, (1 - r) * 3);
      };
      const grid = Array.from({ length: N + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => height(at(i), at(j))));
      return LEVELS.map(level => {
        const path = new Path2D();
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
          const hit = [];
          c.forEach(([x, y], k) => {
            const [x2, y2] = c[(k + 1) % 4], p = grid[y][x] - level, q = grid[y2][x2] - level;
            if (p < 0 !== q < 0) { const t = p / (p - q); hit.push([at(x + (x2 - x) * t) * a, at(y + (y2 - y) * t) * b]); }
          });
          for (let k = 0; k + 1 < hit.length; k += 2) { path.moveTo(...hit[k]); path.lineTo(...hit[k + 1]); }
        }
        return path;
      });
    };

    // the curve the teeth sit on, from the midline outwards
    const curve = side => {
      const pts = [];
      const box = hero.getBoundingClientRect(), c = copy.getBoundingClientRect();
      narrow = innerWidth <= 1080;
      if (narrow) {
        for (let i = 0; i <= 300; i++) {
          const t = i / 300 * Math.PI / 2;
          pts.push([w / 2 + side * w * .42 * Math.sin(t) ** .8, 46 + 210 * (1 - Math.cos(t) ** .8)]);
        }
        pts.push([w / 2 + side * w * .42, 1600]);
        return { pts, mm: w * .42 / 27 };
      }
      const gap = c.top - box.top, x0 = c.left - box.left - 76, mid = (c.top + c.bottom) / 2 - box.top;
      const reach = Math.min(400, c.width * .62), half = c.height / 2 + gap * .47;
      for (let i = 0; i <= 300; i++) {
        const t = i / 300 * Math.PI / 2;
        pts.push([x0 + reach * (1 - Math.cos(t) ** .66), mid - side * half * Math.sin(t) ** .66]);
      }
      pts.push([x0 + reach + 1200, mid - side * half]);
      return { pts, mm: Math.max(9, Math.min(15, gap * .8 / 10.4)) };
    };
    const along = (pts, d) => {
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i - 1], dx = pts[i][0] - x, dy = pts[i][1] - y, len = Math.hypot(dx, dy);
        if (d <= len) return { x: x + dx * d / len, y: y + dy * d / len, turn: Math.atan2(dy, dx) };
        d -= len;
      }
    };

    const on = (ctx, t, draw) => {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.turn);
      ctx.scale(1, t.flip);
      draw();
      ctx.restore();
    };
    const lines = (ctx, t, colour, alpha, count = 99) => on(ctx, t, () => {
      ctx.strokeStyle = colour;
      t.paths.slice(0, count).forEach((p, i) => {
        ctx.globalAlpha = alpha * (i ? .6 : 1);
        ctx.lineWidth = i ? 1 : 1.6;
        ctx.stroke(p);
      });
    });

    const build = () => {
      w = hero.clientWidth; h = hero.clientHeight;
      ratio = Math.min(devicePixelRatio || 1, 2);
      [base, live].forEach(c => { c.width = w * ratio; c.height = h * ratio; });
      teeth = [];
      [1, -1].forEach(side => {
        const { pts, mm } = curve(side);
        let d = 0;
        KINDS.forEach(([wide, deep, cusps], i) => {
          const spot = along(pts, (d + wide / 2) * mm);
          d += wide;
          const a = wide * mm * .475, b = deep * mm * .5;
          const outline = new Path2D();
          for (let k = 0; k <= 72; k++) {
            const t = k / 36 * Math.PI, c = Math.cos(t), s = Math.sin(t);
            outline[k ? 'lineTo' : 'moveTo'](a * Math.sign(c) * Math.abs(c) ** (2 / EDGE), b * Math.sign(s) * Math.abs(s) ** (2 / EDGE));
          }
          // flip keeps the cheek side of every tooth on the outside of the arch
          teeth.push({ ...spot, id: (side > 0 ? 30 : 40) + i + 1, order: side * (d - wide / 2), flip: -side, a, b, cusps, outline, paths: [outline, ...contours(a, b, cusps)] });
        });
      });
      const ctx = base.getContext('2d');
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      teeth.forEach(t => lines(ctx, t, '#9db4ff', narrow ? .13 : .26));
      paint(...state);
    };

    const seat = (ctx, t, amount) => on(ctx, t, () => {
      const g = ctx.createRadialGradient(-t.a * .3, -t.b * .3, 0, 0, 0, Math.max(t.a, t.b) * 1.25);
      g.addColorStop(0, '#fffaf0'); g.addColorStop(.6, '#e6dcc6'); g.addColorStop(1, '#a8987a');
      ctx.globalAlpha = amount * (narrow ? .2 : .92);
      ctx.fillStyle = g;
      ctx.fill(t.outline);
      ctx.strokeStyle = '#7d6b48';
      ctx.lineWidth = 1;
      ctx.globalAlpha *= .45;
      t.paths.slice(1).forEach(p => ctx.stroke(p));
    });

    function paint(step, p, round) {
      state = [step, p, round];
      painted = performance.now();
      if (!teeth.length) return;
      const ctx = live.getContext('2d');
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const soft = narrow ? .45 : 1;
      const find = id => teeth.find(t => t.id === id);
      CASES.slice(0, round).forEach(id => seat(ctx, find(id), 1));
      const t = find(CASES[round]);

      if (step === 0) {
        // the scan passes tooth by tooth from one end of the arch to the other
        const head = -70 + 140 * p;
        teeth.forEach(q => {
          const near = Math.max(0, 1 - Math.abs(q.order - head) / 15);
          if (near) lines(ctx, q, q.order < head ? '#f3d99f' : '#c9d6ff', near * soft);
        });
      } else if (step === 1) {
        lines(ctx, t, '#f3d99f', soft, Math.ceil(t.paths.length * Math.min(1, p / .7)));
      } else if (step === 2) {
        lines(ctx, t, '#f3d99f', .5 * soft);
        on(ctx, t, () => {
          // milling path: back and forth across the chewing surface
          ctx.clip(t.outline);
          ctx.globalAlpha = soft;
          ctx.strokeStyle = '#fff3d2';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const rows = 13, done = Math.min(1, p / .92) * rows;
          for (let i = 0; i < done; i++) {
            const y = -t.b + (i + .5) * 2 * t.b / rows, dir = i % 2 ? -1 : 1;
            ctx.lineTo(-dir * t.a, y);
            ctx.lineTo(dir * t.a * (Math.min(1, done - i) * 2 - 1), y);
          }
          ctx.stroke();
        });
      } else {
        const k = Math.min(1, p / .35);
        seat(ctx, t, k);
        // a single ring marks the crown seating
        const ring = Math.min(1, p / .5);
        if (ring < 1) on(ctx, t, () => { ctx.scale(1 + ring * .4, 1 + ring * .4); ctx.globalAlpha = (1 - ring) * soft; ctx.strokeStyle = '#f3d99f'; ctx.lineWidth = 2; ctx.stroke(t.outline); });
      }

      // contact marks, as left by articulating paper
      marks = marks.filter(m => (m.life -= .008) > 0);
      marks.forEach(m => {
        ctx.globalAlpha = Math.min(1, m.life * 1.6) * .9;
        ctx.fillStyle = m.gold ? '#f0b64e' : '#5b7cfa';
        ctx.beginPath(); ctx.ellipse(m.x, m.y, m.r, m.r * .72, m.turn, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    // keeps the marks fading while the main animation is paused or finished
    const fade = () => {
      if (performance.now() - painted > 40) paint(...state);
      fading = marks.length ? requestAnimationFrame(fade) : 0;
    };
    // moving over a tooth marks its cusps
    if (!calm) hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || narrow) return;
      const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      teeth.forEach(t => {
        if (Math.hypot(t.x - x, t.y - y) > Math.max(t.a, t.b)) return;
        t.cusps.forEach(([u, v], i) => {
          const c = Math.cos(t.turn), s = Math.sin(t.turn), px = u * t.a, py = v * t.b * t.flip;
          const key = `${t.id}-${i}`, old = marks.find(m => m.key === key);
          if (old) old.life = 1;
          else marks.push({ key, x: t.x + px * c - py * s, y: t.y + px * s + py * c, r: t.a * .13 + 2, turn: t.turn + i, gold: i % 2, life: 1 });
        });
      });
      if (marks.length && !fading) fade();
    });

    new ResizeObserver(() => { if (hero.clientWidth !== w || hero.clientHeight !== h) build(); }).observe(hero);
    build();
    // web fonts change the size of the headline the arch wraps around
    if (document.fonts) document.fonts.ready.then(build);
    return { paint, CASES };
  })();

  // Hero: one crown goes from scan to finished restoration
  if ($('.stage')) {
    const stage = $('.stage');
    const box = $('.flow');
    const canvas = $('canvas', box);
    const ctx = canvas.getContext('2d');
    const steps = $$('.flow-steps button');
    const text = $('.flow-text');
    const play = $('.flow-play');
    const hint = $('.flow-hint');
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

    let round = 0, step = 0, time = 0, last = 0, frame = 0, visible = true, playing = !calm, mouse = null;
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
      arch.paint(step, p, round);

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
      hint.textContent = `Tooth ${arch.CASES[round]}. Illustration of a typical zirconia crown workflow.`;
      steps.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
      if (i === 2 && matte) fillBlank();
      if (matte) paint();
    };

    const tick = now => {
      const passed = last ? Math.min(now - last, 60) : 0;
      last = now;
      time += passed;
      if (time >= DURATION[step]) {
        if (step === 3 && round === arch.CASES.length - 1) {
          // four crowns seated: rest here instead of looping forever
          playing = false;
          time = DURATION[3];
          paint(now);
          run();
          return;
        }
        if (step === 3) round++;
        go((step + 1) % 4);
      }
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
      if (playing && time >= DURATION[step]) {
        if (step === 3) round = (round + 1) % arch.CASES.length;
        go(step === 3 ? 0 : step);
      }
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
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe($('.hero'));
      run();
    }).catch(() => { $('.flow-ui').hidden = true; });
  }

  // Gallery: design view on demand, and "Request this" fills the form
  $$('.flip').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', b.closest('.piece').classList.toggle('show-cad'));
  }));
  $$('[data-service]').forEach(a => a.addEventListener('click', () => { $('.form').elements.Service.value = a.dataset.service; }));

  // Comparison slider and its subjects
  if ($('.compare')) {
    const compare = $('.compare');
    const range = $('#reveal-range');
    range.addEventListener('input', () => compare.style.setProperty('--split', `${range.value}%`));
    $$('[data-compare]').forEach(b => b.addEventListener('click', () => {
      const name = b.dataset.compare;
      $('#cmp-solid').src = `assets/img/${name}.webp`;
      $('#cmp-cad').src = `assets/img/${name}-cad.webp`;
      $$('[data-compare]').forEach(o => o.setAttribute('aria-pressed', o === b));
    }));
  }

  // Material tabs, with arrow-key support
  if ($('[role="tab"]')) {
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
  }

  // Quote form feedback. The browser still submits it to the visitor's email app.
  if ($('.form')) {
    const quoteForm = $('.form');
    // links such as contact.html?service=Denture arrive with the restoration chosen
    const wanted = new URLSearchParams(location.search).get('service');
    if ([...quoteForm.elements.Service.options].some(o => o.value === wanted)) quoteForm.elements.Service.value = wanted;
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
  }

  // Case checklist: count what is ready and copy the list
  $$('.tick').forEach(list => {
    // only the lines for the chosen way of sending count
    const boxes = () => $$('input', list).filter(b => !b.closest('[hidden]'));
    const count = $('.tick-count', list);
    const update = () => { count.textContent = `${boxes().filter(b => b.checked).length} of ${boxes().length} ready`; };
    list.addEventListener('change', update);
    $('.tick-copy', list).addEventListener('click', async e => {
      const text = boxes().map(b => `[${b.checked ? 'x' : ' '}] ${b.closest('label').textContent.trim()}`).join('\n');
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; }
      catch { e.target.textContent = 'Copy is not available in this browser'; }
    });
    update();
  });

  // Browsers put choices back when a visitor returns, so each choice is applied on arrival too
  const onChoice = (inputs, apply) => {
    const run = () => { const now = inputs.find(i => i.checked); if (now) apply(now); };
    inputs.forEach(i => i.addEventListener('change', run));
    addEventListener('pageshow', run);
    run();
  };

  // Send a case: scan files or impressions
  const routes = $$('[name="route"]');
  if (routes.length) {
    const asked = routes.find(i => i.value === new URLSearchParams(location.search).get('type'));
    if (asked) asked.checked = true;
    onChoice(routes, now => {
      $$('[data-route]').forEach(el => { el.hidden = el.dataset.route !== now.value; });
      $$('.tick').forEach(list => list.dispatchEvent(new Event('change')));
    });
  }

  // Restoration pages: each option lights the teeth it is often used on
  const spots = $$('[name="spot"]');
  if (spots.length) onChoice(spots, now => {
    const on = now.dataset.teeth.split(' ');
    const posts = now.dataset.posts.split(' ');
    $$('.map .t').forEach(t => {
      t.classList.toggle('on', on.includes(t.dataset.n));
      t.classList.toggle('post', posts.includes(t.dataset.n));
    });
    const say = $('.map figcaption');
    if (say.textContent !== now.dataset.say) say.textContent = now.dataset.say;
  });

  // Restoration finder: best match first, with the reason on the card
  const needs = $$('[name="need"]');
  if (needs.length) {
    const shelf = $('.shelf');
    const found = $('.found');
    const all = found.textContent;
    const cards = $$('.piece', shelf).map((el, i) => ({ el, i, needs: JSON.parse(el.dataset.needs) }));
    onChoice(needs, ({ value, nextElementSibling: label }) => {
      const rank = c => c.needs[value]?.[0] ?? c.i;
      const shown = cards.filter(c => value === 'all' || c.needs[value]);
      cards.forEach(c => {
        c.el.hidden = !shown.includes(c);
        $('.why', c.el)?.remove();
        if (!c.needs[value]) return;
        const why = document.createElement('p');
        why.className = 'why';
        why.textContent = c.needs[value][1];
        $('h3', c.el).after(why);
      });
      shelf.append(...[...cards].sort((a, b) => rank(a) - rank(b)).map(c => c.el));
      shelf.classList.toggle('few', value !== 'all');
      const text = value === 'all' ? all : `${label.textContent}: ${shown.length} ${shown.length === 1 ? 'match' : 'matches, best first'}.`;
      if (found.textContent !== text) found.textContent = text;
    });
  }

  // Compare two materials, read from the tables below it
  const versus = $('.versus');
  if (versus) {
    const tables = $$('.materials');
    const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
    const kinds = make('fieldset', { className: 'pills' }, make('legend', { textContent: 'Type of work' }), ...tables.map((t, i) =>
      make('label', {}, make('input', { type: 'radio', name: 'kind', value: i, checked: i === 0 }), make('span', { textContent: t.dataset.kind }))));
    const board = make('div', { className: 'board' });
    versus.append(kinds, board);
    versus.hidden = false;
    onChoice($$('input', kinds), ({ value }) => {
      const rows = $$('tbody tr', tables[value]);
      const names = rows.map(r => $('th', r).textContent);
      const heads = $$('thead th', tables[value]).slice(1).map(h => h.textContent);
      const pickers = ['First material', 'Second material'].map((title, side) => {
        const select = make('select', { ariaLabel: title }, ...names.map(n => new Option(n)));
        select.selectedIndex = side ? Math.min(3, rows.length - 1) : 0;
        return select;
      });
      const pictures = pickers.map(() => make('img', { alt: '', width: 900, height: 900 }));
      const titles = pickers.map(() => make('b', { ariaHidden: 'true' })); // phones: the full name, as the narrow list cuts it off
      const links = pickers.map(() => make('a', { className: 'more', textContent: 'Read more' }));
      const lines = heads.map(h => ({ cells: pickers.map(() => make('td')), h }));
      const fill = () => pickers.forEach((select, side) => {
        const row = rows[select.selectedIndex];
        pictures[side].src = `assets/img/${row.dataset.img}.webp`;
        titles[side].textContent = select.value;
        links[side].href = row.dataset.url;
        links[side].ariaLabel = `Read more about ${select.value}`;
        $$('td', row).forEach((td, i) => lines[i].cells[side].replaceChildren(...[...td.childNodes].map(n => n.cloneNode(true))));
        // the same material cannot be on both sides
        [...pickers[1 - side].options].forEach((o, i) => { o.disabled = i === select.selectedIndex; });
      });
      pickers.forEach(select => select.addEventListener('change', fill));
      board.replaceChildren(make('table', {},
        make('thead', {}, make('tr', {}, make('td'), ...pickers.map((select, side) => make('th', { scope: 'col' }, pictures[side], titles[side], select)))),
        make('tbody', {}, ...lines.map(l => make('tr', {}, make('th', { scope: 'row', textContent: l.h }), ...l.cells)),
          make('tr', { className: 'links-row' }, make('td'), ...links.map(a => make('td', {}, a))))));
      fill();
    });
  }

  // Videos: nothing loads until play is pressed, and only one plays at a time
  const stopClips = () => $$('.clip-live').forEach(el => { el.previousElementSibling.hidden = false; el.remove(); });
  $$('a.clip-play').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // opens in a new tab as usual
    e.preventDefault();
    stopClips();
    const { youtube, captions, title, focus } = a.dataset;
    const live = document.createElement(youtube ? 'iframe' : 'video');
    live.className = 'clip-live';
    live.title = title;
    if (youtube) {
      live.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      live.allowFullscreen = true;
      live.referrerPolicy = 'strict-origin-when-cross-origin';
      live.src = `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0&playsinline=1`;
    } else {
      Object.assign(live, { controls: true, autoplay: true, playsInline: true, src: a.getAttribute('href') });
      if (focus) { live.classList.add('fill'); live.style.objectPosition = focus; }
      if (captions) live.append(Object.assign(document.createElement('track'), { kind: 'captions', srclang: 'en', label: 'English', src: captions, default: true }));
      live.addEventListener('error', () => {
        stopClips();
        if ($('.clip-error', a.parentElement)) return;
        a.after(Object.assign(document.createElement('p'), { className: 'clip-error', role: 'alert', textContent: 'This video could not be loaded. Please try again later.' }));
      });
    }
    $('.clip-error', a.parentElement)?.remove();
    a.after(live);
    a.hidden = true;
    live.focus();
  }));
  const chapters = $$('[name="chapter"]');
  // the list sits under the video on small screens, so bring the video back into view
  chapters.forEach(i => i.addEventListener('change', () => {
    const view = $('.film-view');
    if (innerWidth <= 1080 && view.getBoundingClientRect().top < 0) view.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' });
  }));
  if (chapters.length) onChoice(chapters, now => {
    stopClips();
    $$('[data-chapter]').forEach(el => { el.hidden = el.dataset.chapter !== now.value; });
  });

  // Prescription form
  $('[data-print]')?.addEventListener('click', () => print());

  // A scan line passes over each heading once; the text itself is never hidden
  if (!calm && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('scan');
      seen.unobserve(e.target);
    }), { rootMargin: '0px 0px -15% 0px' });
    $$('.head, .audience > div').forEach(el => seen.observe(el));
  }

  // Once the page has settled, fetch the remaining pictures so none arrives late
  if (!navigator.connection?.saveData) {
    const fetchRest = () => setTimeout(() => $$('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; }), 1200);
    document.readyState === 'complete' ? fetchRest() : addEventListener('load', fetchRest);
  }

  // Case builder, on the landing page only
  if (!$('.planner')) return;
  const planner = $('.planner');
  const app = $('.app');
  const mouth = $('.mouth');
  const picked = new Map(); // tooth number -> restoration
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

  const types = new Map($$('[name="plan-type"]', planner).map(input => {
    const label = input.closest('label');
    return [input.value, { short: label.textContent.trim(), tone: label.className }];
  }));
  const chosen = name => $(`input[name="${name}"]:checked`, planner).value;
  const summary = $('#summary');
  const use = $('#use-plan');
  const groups = $('.picked');
  const system = $('#plan-system');
  const date = $('#plan-date');
  const count = n => `${n} ${n === 1 ? 'tooth' : 'teeth'}`;
  // [restoration, its teeth], in the order the restorations are listed
  const plan = () => [...types.keys()]
    .map(type => [type, [...picked].filter(([, t]) => t === type).map(([n]) => n).sort((a, b) => a - b)])
    .filter(([, list]) => list.length);
  const today = new Date();
  date.min = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map(v => String(v).padStart(2, '0')).join('-');

  // give a tooth a restoration, or clear it when type is empty
  function place(n, type) {
    const b = teeth.get(n);
    type ? picked.set(n, type) : picked.delete(n);
    b.className = `tooth ${type ? types.get(type).tone : ''}`;
    b.setAttribute('aria-pressed', Boolean(type));
    b.setAttribute('aria-label', `Tooth ${n}${type ? `, ${types.get(type).short}` : ''}`);
  }
  function toggle(n) {
    const type = chosen('plan-type');
    place(n, picked.get(n) === type ? '' : type);
    summarise();
  }
  function summarise() {
    const now = types.get(chosen('plan-type'));
    const list = plan();
    const shade = chosen('plan-shade');
    $('#place').className = `place ${now.tone}`;
    $('#place b').textContent = now.short;
    $('#system-field').hidden = !list.some(([type]) => type === 'Implant restoration');
    use.disabled = !picked.size;
    $('#count').textContent = picked.size;
    $('#count-label').textContent = `${picked.size === 1 ? 'tooth' : 'teeth'} selected`;
    summary.textContent = picked.size
      ? `${count(picked.size)}, ${list.length === 1 ? types.get(list[0][0]).short : `${list.length} restoration types`}, shade ${shade}`
      : 'Tap a tooth on the chart to begin.';
    groups.replaceChildren(...list.map(([type, numbers]) => {
      const { short, tone } = types.get(type);
      const group = document.createElement('div');
      group.className = tone;
      const title = document.createElement('p');
      title.textContent = short;
      const ul = document.createElement('ul');
      ul.setAttribute('aria-label', `${short}: press a tooth to remove it`);
      ul.append(...numbers.map(n => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = `${n} \u00d7`;
        b.setAttribute('aria-label', `Remove tooth ${n}`);
        b.addEventListener('click', () => { place(n, ''); summarise(); teeth.get(n).focus(); });
        li.append(b);
        return li;
      }));
      group.append(title, ul);
      return group;
    }));
    $$('[data-arch]').forEach(b => b.setAttribute('aria-pressed', jaws[b.dataset.arch].every(n => picked.get(n) === chosen('plan-type'))));
  }
  $$('[data-arch]').forEach(b => b.addEventListener('click', () => {
    const type = chosen('plan-type');
    const list = jaws[b.dataset.arch];
    const full = list.every(n => picked.get(n) === type);
    list.forEach(n => place(n, full ? '' : type));
    summarise();
  }));
  planner.addEventListener('change', summarise);
  $('#clear-plan').addEventListener('click', () => { [...picked.keys()].forEach(n => place(n, '')); summarise(); });

  // Add the outline below whatever is already written; adding again replaces only the earlier outline
  let added = '';
  use.addEventListener('click', () => {
    const form = $('.form');
    const { Service, Message, Name } = form.elements;
    const list = plan();
    const outline = [
      'Case outline (FDI numbering)',
      ...list.map(([type, numbers]) => `- ${type}: ${numbers.join(', ')} (${count(numbers.length)})`),
      `- Shade: ${chosen('plan-shade')}`,
      !$('#system-field').hidden && system.value.trim() && `- Implant system: ${system.value.trim()}`,
      date.value && `- Date needed: ${date.value}`
    ].filter(Boolean).join('\n');
    Service.value = list.length === 1 ? list[0][0] : 'Several / not sure';
    Message.value = added && Message.value.includes(added)
      ? Message.value.replace(added, () => outline)
      : [Message.value.trimEnd(), outline].filter(Boolean).join('\n\n');
    added = outline;
    Message.rows = Math.min(14, Math.max(4, Message.value.split('\n').length + 1));
    Message.dispatchEvent(new Event('input', { bubbles: true }));
    $('#quote').scrollIntoView();
    Name.focus({ preventScroll: true });
  });
  // links such as index.html?restoration=Denture#builder arrive with the type chosen
  const start = new URLSearchParams(location.search).get('restoration');
  if (types.has(start)) $$('[name="plan-type"]', planner).find(i => i.value === start).checked = true;
  app.hidden = false;
  $('.planner-off').remove();
  summarise();
})();
