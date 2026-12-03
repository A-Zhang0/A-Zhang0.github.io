/* April Zhang — site interactions. Plain JS, no dependencies. */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };

  /* ---------- Mobile nav ---------- */
  const toggle = $('.nav-toggle');
  const links = $('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* ---------- Title page: the cover swings open once per visit ---------- */
  const spread = $('.title-spread');
  if (spread && !reduced && !store.get('az-cover-opened')) {
    spread.classList.add('intro');
    store.set('az-cover-opened', '1');
  }

  /* ---------- Scroll reveal ---------- */
  const revealTargets = $$('main section, main .project, .library-card');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealTargets.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.9) {
        el.classList.add('reveal');
        io.observe(el);
      }
    });
  }

  /* ---------- Violin string: hover to wobble, click to pluck a note ---------- */
  const string = $('.string');
  if (string) {
    const path = $('path', string);
    const NOTES = [196.0, 293.66, 440.0, 659.25]; // G3 D4 A4 E5: a violin's open strings
    let raf = 0;
    let audio = null;

    const vibrate = (amp) => {
      cancelAnimationFrame(raf);
      if (reduced) return;
      const t0 = performance.now();
      const frame = (now) => {
        const t = (now - t0) / 1000;
        const a = amp * Math.exp(-t * 3.2) * Math.sin(t * 2 * Math.PI * 11);
        path.setAttribute('d', `M4 7 Q 130 ${(7 + a).toFixed(2)} 256 7`);
        if (t < 1.6) raf = requestAnimationFrame(frame);
        else path.setAttribute('d', 'M4 7 Q 130 7 256 7');
      };
      raf = requestAnimationFrame(frame);
    };

    // Karplus–Strong plucked string: a burst of noise fed through a decaying delay line.
    const pluck = (freq) => {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = audio || new Ctx();
      const sr = audio.sampleRate;
      const len = Math.floor(sr * 1.6);
      const buf = audio.createBuffer(1, len, sr);
      const out = buf.getChannelData(0);
      const period = Math.round(sr / freq);
      const ring = new Float32Array(period).map(() => Math.random() * 2 - 1);
      for (let i = 0; i < len; i++) {
        const j = i % period;
        const next = ring[(j + 1) % period];
        out[i] = ring[j];
        ring[j] = 0.996 * 0.5 * (ring[j] + next);
      }
      const src = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.value = 0.25;
      src.buffer = buf;
      src.connect(gain).connect(audio.destination);
      src.start();
    };

    string.addEventListener('pointerenter', () => vibrate(3));
    string.addEventListener('click', () => {
      vibrate(6);
      pluck(NOTES[Math.floor(Math.random() * NOTES.length)]);
      string.classList.remove('hinted');
    });
    if (!reduced) setTimeout(() => string.classList.add('hinted'), 2600);
    setTimeout(() => string.classList.remove('hinted'), 7000);
  }

  /* ---------- Bookshelf: pull a spine, the book opens ---------- */
  const book = $('#openBook');
  if (book) {
    const field = (name) => $(`[data-f="${name}"]`, book);
    const spines = $$('.spine, [data-pile]');
    let current = null;

    const close = () => {
      book.hidden = true;
      book.classList.remove('is-open');
      spines.forEach((s) => s.setAttribute('aria-expanded', 'false'));
      if (current) current.focus();
      current = null;
    };

    const open = (el) => {
      const isPile = el.hasAttribute('data-pile');
      const d = el.dataset;
      const title = isPile ? 'Reading now' : el.textContent.trim();
      field('chapter').textContent = isPile ? 'Appendix' : `Chapter ${String(d.chapter).padStart(2, '0')}`;
      field('title').textContent = title;
      field('meta').textContent = isPile ? 'The pile on the nightstand, December 2026' : d.meta;
      field('tags').innerHTML = '';
      (isPile ? ['Dumas', 'Melville', 'Levin'] : d.tags.split(' · ')).forEach((t) => {
        const s = document.createElement('span');
        s.textContent = t;
        field('tags').appendChild(s);
      });
      field('blurb').textContent = isPile
        ? 'The Count of Monte Cristo, Moby-Dick, and The Stepford Wives, all at once. The to-read pile behind them grows faster than I clear it. If you think I would love a book, send it my way.'
        : d.blurb;
      const actions = field('actions');
      actions.innerHTML = '';
      const add = (href, label, external) => {
        const a = document.createElement('a');
        a.className = 'underline-link';
        a.href = href;
        a.textContent = label;
        if (external) { a.target = '_blank'; a.rel = 'noopener'; }
        actions.appendChild(a);
      };
      if (isPile) add('mailto:aprilz@wustl.edu?subject=A%20book%20recommendation', 'Recommend a book →');
      else {
        add(el.getAttribute('href'), 'Read the full chapter →');
        if (d.ext) add(d.ext, d.extLabel, true);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'book-close';
      btn.textContent = 'Close the book ×';
      btn.addEventListener('click', close);
      actions.appendChild(btn);

      const n = isPile ? 99 : Number(d.chapter);
      field('folio-l').textContent = `— ${n * 2 + 10} —`;
      field('folio-r').textContent = `— ${n * 2 + 11} —`;
      const cover = field('cover');
      cover.style.setProperty('--cover', isPile ? '#5C6E6B' : getComputedStyle(el).getPropertyValue('--c'));
      cover.textContent = title;

      spines.forEach((s) => s.setAttribute('aria-expanded', String(s === el)));
      current = el;
      book.hidden = false;
      book.classList.remove('is-open');
      void book.offsetWidth; // restart the cover animation
      book.classList.add('is-open');
      field('title').focus({ preventScroll: true });
      const r = book.getBoundingClientRect();
      if (r.bottom > window.innerHeight) book.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    };

    spines.forEach((el) => el.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open in a new tab
      e.preventDefault();
      if (current === el && !book.hidden) close();
      else open(el);
    }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !book.hidden) close(); });
  }

  /* ---------- Projects: filter chips ---------- */
  const filterBtns = $$('[data-filter]');
  if (filterBtns.length) {
    const projects = $$('.project[data-cat]');
    filterBtns.forEach((b) => b.addEventListener('click', () => {
      const f = b.dataset.filter;
      filterBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      projects.forEach((p) => {
        const show = f === 'all' || p.dataset.cat.split(' ').includes(f);
        p.classList.toggle('is-filtered', !show);
        if (show) p.classList.add('is-in');
      });
    }));
  }

  /* ---------- K-means playground ---------- */
  const km = $('[data-kmeans]');
  if (km) {
    const canvas = $('canvas', km);
    const ctx = canvas.getContext('2d');
    const status = $('[data-km="status"]', km);
    const K = 3;
    const COLORS = ['#0E5E63', '#A8714B', '#B07D24'];
    let pts = [];
    let cents = [];
    let labels = [];
    let iter = 0;
    let timer = 0;

    const size = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };
    let dims = size();

    const gauss = () => {
      let u = 0; let v = 0;
      while (!u) u = Math.random();
      while (!v) v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    const scatter = () => {
      pts = [];
      for (let c = 0; c < K; c++) {
        const cx = 0.18 + c * 0.32 + (Math.random() - 0.5) * 0.12;
        const cy = 0.2 + Math.random() * 0.6;
        for (let i = 0; i < 26; i++) pts.push([cx + gauss() * 0.07, cy + gauss() * 0.1]);
      }
      pts = pts.map(([x, y]) => [Math.min(0.98, Math.max(0.02, x)), Math.min(0.96, Math.max(0.04, y))]);
      cents = []; labels = []; iter = 0;
      status.textContent = 'k = 3 · ready';
      draw();
    };
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    // k-means++ style seeding, like the class project: start anywhere, then farthest-ish points
    const seed = () => {
      cents = [pts[Math.floor(Math.random() * pts.length)].slice()];
      while (cents.length < K) {
        const dist = pts.map((p) => Math.min(...cents.map((c) => d2(p, c))));
        const total = dist.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        let i = 0;
        while ((r -= dist[i]) > 0 && i < pts.length - 1) i++;
        cents.push(pts[i].slice());
      }
    };
    const step = () => {
      labels = pts.map((p) => {
        let best = 0;
        cents.forEach((c, k) => { if (d2(p, c) < d2(p, cents[best])) best = k; });
        return best;
      });
      let moved = 0;
      cents = cents.map((c, k) => {
        const mine = pts.filter((_, i) => labels[i] === k);
        if (!mine.length) return c;
        const n = [mine.reduce((s, p) => s + p[0], 0) / mine.length, mine.reduce((s, p) => s + p[1], 0) / mine.length];
        moved += Math.sqrt(d2(n, c));
        return n;
      });
      iter++;
      const cost = pts.reduce((s, p, i) => s + d2(p, cents[labels[i]]), 0);
      status.textContent = `k = 3 · iteration ${iter} · cost ${(cost * 100).toFixed(2)}`;
      draw();
      return moved > 1e-4;
    };
    const draw = () => {
      const { w, h } = dims;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(30,34,53,0.06)';
      for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      pts.forEach((p, i) => {
        ctx.fillStyle = labels.length ? COLORS[labels[i]] : '#9A94A8';
        ctx.globalAlpha = labels.length ? 0.85 : 0.6;
        ctx.beginPath(); ctx.arc(p[0] * w, p[1] * h, 3.4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      cents.forEach((c, k) => {
        const x = c[0] * w; const y = c[1] * h;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke();
        ctx.strokeStyle = COLORS[k]; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke();
      });
    };
    const run = () => {
      clearInterval(timer);
      if (pts.length < K) return;
      seed(); iter = 0; labels = [];
      draw();
      timer = setInterval(() => {
        if (!step() || iter > 25) { clearInterval(timer); status.textContent += ' · converged'; }
      }, reduced ? 120 : 520);
    };

    $('[data-km="step"]', km).addEventListener('click', run);
    $('[data-km="reset"]', km).addEventListener('click', () => { clearInterval(timer); scatter(); });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      pts.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
      if (cents.length) step(); else draw();
    });
    window.addEventListener('resize', () => { dims = size(); draw(); });
    scatter();
  }

  /* ---------- About: a skate trace that draws itself down the timeline ---------- */
  const timelines = $$('.timeline');
  const traces = timelines.map((tl) => {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'skate-trace');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    const blade = document.createElementNS(NS, 'circle');
    blade.setAttribute('r', '4');
    svg.append(path, blade);
    tl.prepend(svg);
    const items = $$('.timeline-item', tl);
    let len = 0;
    const build = () => {
      const h = tl.offsetHeight;
      svg.setAttribute('height', h);
      svg.style.height = `${h}px`;
      const ys = items.map((it) => it.offsetTop + 10.5);
      let d = `M12 ${ys[0]}`;
      for (let i = 1; i < ys.length; i++) {
        const a = ys[i - 1]; const b = ys[i]; const m = (a + b) / 2;
        const swing = i % 2 ? 9 : -9;
        // an S-curve between dots with a small figure-skating loop in the middle
        d += ` C ${12 + swing} ${a + (m - a) * 0.5}, ${12 + swing * 1.4} ${m - 14}, ${12 + swing * 0.2} ${m - 4}`;
        d += ` C ${12 - swing * 0.9} ${m + 4}, ${12 - swing * 0.6} ${m - 10}, ${12 + swing * 0.5} ${m + 2}`;
        d += ` C ${12 + swing} ${m + 16}, ${12 + swing * 0.3} ${b - 10}, 12 ${b}`;
      }
      path.setAttribute('d', d);
      len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
    };
    build();
    return { tl, path, blade, items, build, get len() { return len; } };
  });

  /* ---------- Scroll-driven bits: ribbon, skate trace, banner drift ---------- */
  const ribbon = $('.ribbon');
  const drift = $$('.parallax-img');
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (ribbon) ribbon.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(3) : '0');

    traces.forEach((t) => {
      const r = t.tl.getBoundingClientRect();
      const line = window.innerHeight * 0.7;
      const p = reduced ? 1 : Math.max(0, Math.min(1, (line - r.top) / r.height));
      t.path.style.strokeDashoffset = String(t.len * (1 - p));
      const pt = t.path.getPointAtLength(t.len * p);
      t.blade.setAttribute('cx', pt.x);
      t.blade.setAttribute('cy', pt.y);
      t.blade.style.opacity = p > 0 && p < 1 ? '1' : '0';
      t.items.forEach((it) => it.classList.toggle('reached', r.top + it.offsetTop + 10 <= line || reduced));
    });

    if (!reduced) {
      const vh = window.innerHeight;
      drift.forEach((el) => {
        const rect = el.parentElement.getBoundingClientRect();
        const c = (rect.top + rect.height / 2 - vh / 2) / vh;
        el.style.transform = `translateY(${Math.max(-1, Math.min(1, c)) * 24}px)`;
      });
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { traces.forEach((t) => t.build()); onScroll(); });
  window.addEventListener('load', () => { traces.forEach((t) => t.build()); update(); });
  update();

  /* ---------- Contact: stamp the library card ---------- */
  const stamp = $('.stamp');
  if (stamp) setTimeout(() => stamp.classList.add('is-stamped'), reduced ? 0 : 500);


  /* ---------- Now-reading player ---------- */
  const player = $('[data-player]');
  if (player) {
    const BOOKS = [
      ['The Count of Monte Cristo', 'Alexandre Dumas'],
      ['Moby-Dick', 'Herman Melville'],
      ['The Stepford Wives', 'Ira Levin'],
    ];
    let i = 0;
    const show = () => {
      $('[data-p="track"]', player).textContent = `TRACK 0${i + 1} / 0${BOOKS.length}`;
      $('[data-p="title"]', player).textContent = BOOKS[i][0];
      $('[data-p="author"]', player).textContent = BOOKS[i][1];
    };
    const play = $('[data-p="play"]', player);
    play.addEventListener('click', () => {
      const on = player.classList.toggle('playing');
      play.innerHTML = on ? '&#10074;&#10074;' : '&#9654;';
      play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    });
    $('[data-p="prev"]', player).addEventListener('click', () => { i = (i + BOOKS.length - 1) % BOOKS.length; show(); });
    $('[data-p="next"]', player).addEventListener('click', () => { i = (i + 1) % BOOKS.length; show(); });
  }

  /* ---------- Footer visit counter (this browser only, kept honest) ---------- */
  const row = $('footer .footer-row');
  if (row) {
    let n = 1;
    try {
      n = Number(localStorage.getItem('az-visits') || 0) + 1;
      localStorage.setItem('az-visits', String(n));
    } catch (e) { /* storage blocked: show 1 */ }
    const c = document.createElement('span');
    c.className = 'counter';
    c.innerHTML = `your visits <b>${String(n).padStart(5, '0')}</b>`;
    c.title = 'Counted in your browser only';
    row.insertBefore(c, row.children[1] || null);
  }

  /* ---------- Back to top ---------- */
  $$('.back-top').forEach((b) => b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })));
})();
