/* april.os: window manager and little apps. Plain JS, no dependencies. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPhone = () => matchMedia('(max-width: 760px)').matches;
  const desktop = $('#desktop');
  const tasks = $('.tasks');
  let z = 10;
  const startBtn = $('.start');
  const startMenu = $('#startmenu');

  /* ---------- Window manager ---------- */
  const wins = $$('.win');
  wins.forEach((w) => {
    const bar = document.createElement('div');
    bar.className = 'win-bar';
    bar.innerHTML = `<span class="win-title"></span><div class="win-btns">
      <button type="button" data-act="min" aria-label="Minimize">_</button>
      <button type="button" data-act="max" aria-label="Maximize">□</button>
      <button type="button" data-act="close" aria-label="Close">×</button></div>`;
    $('.win-title', bar).textContent = w.dataset.title;
    w.prepend(bar);
    if (w.classList.contains('widget')) $('[data-act="max"]', bar).remove();
    place(w);

    bar.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'close') close(w);
      else if (act === 'min') minimize(w);
      else if (act === 'max') w.classList.toggle('maxed');
    });
    bar.addEventListener('dblclick', (e) => { if (!e.target.closest('button') && !w.classList.contains('widget')) w.classList.toggle('maxed'); });
    w.addEventListener('pointerdown', () => focus(w));
    drag(w, bar);
  });

  function place(w) {
    const dw = desktop.clientWidth;
    const dh = desktop.clientHeight;
    const width = Math.min(Number(w.dataset.w) || 480, dw - 24);
    w.style.width = `${width}px`;
    let x = (parseFloat(w.dataset.x) / 100) * dw;
    let y = (parseFloat(w.dataset.y) / 100) * dh;
    x = Math.max(12, Math.min(x, dw - width - 12));
    y = Math.max(12, Math.min(y, dh - 140));
    w.style.left = `${x}px`;
    w.style.top = `${y}px`;
  }

  function focus(w) {
    wins.forEach((o) => o.classList.toggle('active', o === w));
    w.style.zIndex = String(++z);
    $$('button', tasks).forEach((b) => b.classList.toggle('on', b.dataset.win === w.id));
  }

  function taskButton(w) {
    let b = $(`button[data-win="${w.id}"]`, tasks);
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.dataset.win = w.id;
      b.textContent = w.dataset.title;
      b.addEventListener('click', () => {
        if (w.hidden) open(w.id);
        else if (w.classList.contains('active')) minimize(w);
        else focus(w);
      });
      tasks.appendChild(b);
    }
    return b;
  }

  function open(id) {
    const w = document.getElementById(id);
    if (!w || !w.classList.contains('win')) return;
    const wasHidden = w.hidden;
    w.hidden = false;
    if (wasHidden && !w.dataset.placed) { place(w); w.dataset.placed = '1'; }
    taskButton(w);
    focus(w);
    w.dispatchEvent(new CustomEvent('win:open'));
    if (!w.classList.contains('widget')) history.replaceState(null, '', `#${id}`);
    closeStart();
  }
  function close(w) {
    w.hidden = true;
    w.classList.remove('maxed');
    $(`button[data-win="${w.id}"]`, tasks)?.remove();
    if (location.hash === `#${w.id}`) history.replaceState(null, '', location.pathname);
  }
  function minimize(w) {
    w.hidden = true;
    $(`button[data-win="${w.id}"]`, tasks)?.classList.remove('on');
  }

  function drag(w, handle) {
    let sx = 0; let sy = 0; let ox = 0; let oy = 0; let on = false;
    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || isPhone() || w.classList.contains('maxed')) return;
      on = true;
      sx = e.clientX; sy = e.clientY;
      ox = w.offsetLeft; oy = w.offsetTop;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!on) return;
      const maxX = desktop.clientWidth - 60;
      const maxY = desktop.clientHeight - 40;
      w.style.left = `${Math.max(-w.offsetWidth + 80, Math.min(maxX, ox + e.clientX - sx))}px`;
      w.style.top = `${Math.max(0, Math.min(maxY, oy + e.clientY - sy))}px`;
    });
    const end = () => { on = false; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  // anything with data-open opens that window
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open]');
    if (!t) return;
    $$('.icon').forEach((i) => i.classList.toggle('selected', i === t));
    open(t.dataset.open);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#startmenu').hidden) { closeStart(); return; }
    const active = $('.win.active:not([hidden])');
    if (active && !active.classList.contains('widget')) close(active);
  });

  // first view
  const fromHash = location.hash.slice(1);
  if (!isPhone()) open('reading');
  open('welcome');
  if (fromHash && document.getElementById(fromHash)?.classList.contains('win')) open(fromHash);
  window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id) open(id); });
  window.addEventListener('resize', () => wins.forEach((w) => { if (!w.hidden && !isPhone()) {
    const maxX = desktop.clientWidth - w.offsetWidth - 12;
    if (w.offsetLeft > maxX) w.style.left = `${Math.max(12, maxX)}px`;
  } }));

  /* ---------- Start menu ---------- */
  function closeStart() { startMenu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); }
  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const show = startMenu.hidden;
    startMenu.hidden = !show;
    startBtn.setAttribute('aria-expanded', String(show));
    if (show) $('button, a', startMenu).focus();
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.startmenu, .start')) closeStart(); });

  /* ---------- Tray: clock + honest visit counter ---------- */
  const clock = $('.clock');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }).format(new Date()).toLowerCase();
  };
  tick();
  setInterval(tick, 20000);
  try {
    const n = Number(localStorage.getItem('az-visits') || 0) + 1;
    localStorage.setItem('az-visits', String(n));
    $('.visits b').textContent = String(n).padStart(5, '0');
  } catch (e) { /* storage blocked */ }

  /* ---------- Now reading ---------- */
  const reading = $('#reading');
  const BOOKS = [['The Count of Monte Cristo', 'Alexandre Dumas'], ['Moby-Dick', 'Herman Melville'], ['The Stepford Wives', 'Ira Levin']];
  let bi = 0;
  const showBook = () => {
    $('[data-p="track"]', reading).textContent = `0${bi + 1}/0${BOOKS.length}`;
    $('[data-p="title"]', reading).textContent = BOOKS[bi][0];
    $('[data-p="author"]', reading).textContent = BOOKS[bi][1];
  };
  const playBtn = $('[data-p="play"]', reading);
  playBtn.addEventListener('click', () => {
    const on = reading.classList.toggle('playing');
    playBtn.textContent = on ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
  });
  $('[data-p="prev"]', reading).addEventListener('click', () => { bi = (bi + BOOKS.length - 1) % BOOKS.length; showBook(); });
  $('[data-p="next"]', reading).addEventListener('click', () => { bi = (bi + 1) % BOOKS.length; showBook(); });

  /* ---------- Projects explorer ---------- */
  const files = $$('.files button');
  const docs = $$('.preview article');
  const select = (btn) => {
    files.forEach((f) => f.setAttribute('aria-selected', String(f === btn)));
    docs.forEach((d) => { d.hidden = d.dataset.doc !== btn.dataset.file; });
  };
  files.forEach((f) => f.addEventListener('click', () => select(f)));
  select(files[0]);
  $$('.folders button').forEach((b) => b.addEventListener('click', () => {
    const cat = b.dataset.filter;
    $$('.folders button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    let first = null;
    files.forEach((f) => {
      const show = cat === 'all' || f.dataset.cat.split(' ').includes(cat);
      f.parentElement.hidden = !show;
      if (show && !first) first = f;
    });
    if (first) select(first);
  }));

  /* ---------- Profile tabs ---------- */
  const tabs = $$('[role="tab"]');
  const pick = (t) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = tabs[(i + d + tabs.length) % tabs.length];
      pick(n); n.focus();
    });
  });
  pick(tabs[0]);

  /* ---------- Bookshelf ---------- */
  const spines = $$('.spine');
  spines.forEach((s) => s.addEventListener('click', () => {
    const [title, author, status] = s.dataset.book.split('|');
    spines.forEach((x) => x.setAttribute('aria-pressed', String(x === s)));
    $('[data-b="title"]').textContent = title;
    $('[data-b="author"]').textContent = `by ${author}`;
    $('[data-b="status"]').textContent = status === 'reading now' ? '♪ on the nightstand right now' : '✿ all-time favorite';
  }));

  /* ---------- Violin (Karplus–Strong plucked strings) ---------- */
  let audio = null;
  const pluck = (freq) => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = audio || new Ctx();
    const sr = audio.sampleRate;
    const len = Math.floor(sr * 1.8);
    const buf = audio.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    const period = Math.round(sr / freq);
    const ring = new Float32Array(period).map(() => Math.random() * 2 - 1);
    for (let i = 0; i < len; i++) {
      const j = i % period;
      out[i] = ring[j];
      ring[j] = 0.996 * 0.5 * (ring[j] + ring[(j + 1) % period]);
    }
    const src = audio.createBufferSource();
    const gain = audio.createGain();
    gain.gain.value = 0.28;
    src.buffer = buf;
    src.connect(gain).connect(audio.destination);
    src.start();
  };
  const strings = $$('.strings button');
  const play = (b) => {
    pluck(Number(b.dataset.note));
    b.classList.remove('ring');
    void b.offsetWidth;
    b.classList.add('ring');
  };
  strings.forEach((b) => {
    b.addEventListener('click', () => play(b));
    b.addEventListener('pointerenter', (e) => { if (e.buttons === 1) play(b); }); // strum by dragging
  });
  document.addEventListener('keydown', (e) => {
    if ($('#violin').hidden || e.target.closest('input, textarea')) return;
    const b = strings.find((s) => s.dataset.key === e.key.toLowerCase());
    if (b) play(b);
  });

  /* ---------- k-means playground ---------- */
  const km = $('[data-kmeans]');
  const canvas = $('canvas', km);
  const ctx = canvas.getContext('2d');
  const status = $('[data-km="status"]', km);
  const K = 3;
  const COLORS = ['#1E9A9A', '#A8714B', '#E0A93B'];
  let pts = []; let cents = []; let labels = []; let iter = 0; let timer = 0; let dims = { w: 520, h: 240 };
  const size = () => {
    const dpr = window.devicePixelRatio || 1;
    dims = { w: canvas.clientWidth || 520, h: canvas.clientHeight || 240 };
    canvas.width = Math.round(dims.w * dpr);
    canvas.height = Math.round(dims.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const gauss = () => { let u = 0; let v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const draw = () => {
    const { w, h } = dims;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(159,218,211,0.35)';
    for (let x = 10; x < w; x += 20) for (let y = 10; y < h; y += 20) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
    pts.forEach((p, i) => {
      ctx.fillStyle = labels.length ? COLORS[labels[i]] : '#B9A28C';
      ctx.beginPath(); ctx.arc(p[0] * w, p[1] * h, 4, 0, 7); ctx.fill();
    });
    cents.forEach((c, k) => {
      const x = c[0] * w; const y = c[1] * h;
      ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff'; ctx.fillText('✿', x + 1, y + 1);
      ctx.fillStyle = COLORS[k]; ctx.fillText('✿', x, y);
    });
  };
  const scatter = () => {
    pts = [];
    for (let c = 0; c < K; c++) {
      const cx = 0.18 + c * 0.32 + (Math.random() - 0.5) * 0.12;
      const cy = 0.25 + Math.random() * 0.5;
      for (let i = 0; i < 24; i++) pts.push([Math.min(0.97, Math.max(0.03, cx + gauss() * 0.07)), Math.min(0.95, Math.max(0.05, cy + gauss() * 0.1))]);
    }
    cents = []; labels = []; iter = 0;
    status.textContent = 'k = 3 · ready';
    draw();
  };
  const seed = () => {
    cents = [pts[Math.floor(Math.random() * pts.length)].slice()];
    while (cents.length < K) {
      const dist = pts.map((p) => Math.min(...cents.map((c) => d2(p, c))));
      let r = Math.random() * dist.reduce((a, b) => a + b, 0);
      let i = 0;
      while ((r -= dist[i]) > 0 && i < pts.length - 1) i++;
      cents.push(pts[i].slice());
    }
  };
  const step = () => {
    labels = pts.map((p) => cents.reduce((best, c, k) => (d2(p, c) < d2(p, cents[best]) ? k : best), 0));
    let moved = 0;
    cents = cents.map((c, k) => {
      const mine = pts.filter((_, i) => labels[i] === k);
      if (!mine.length) return c;
      const n = [mine.reduce((s, p) => s + p[0], 0) / mine.length, mine.reduce((s, p) => s + p[1], 0) / mine.length];
      moved += Math.sqrt(d2(n, c));
      return n;
    });
    iter++;
    status.textContent = `k = 3 · iteration ${iter}`;
    draw();
    return moved > 1e-4;
  };
  $('[data-km="step"]', km).addEventListener('click', () => {
    clearInterval(timer);
    if (pts.length < K) return;
    seed(); labels = []; iter = 0; draw();
    timer = setInterval(() => { if (!step() || iter > 25) { clearInterval(timer); status.textContent += ' · converged ✿'; } }, reduced ? 120 : 500);
  });
  $('[data-km="reset"]', km).addEventListener('click', () => { clearInterval(timer); scatter(); });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    pts.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
    if (cents.length) step(); else draw();
  });
  $('#kmeans').addEventListener('win:open', () => { size(); if (!pts.length) scatter(); else draw(); });

  /* ---------- Mail: compose opens the visitor's email app ---------- */
  $('[data-compose]').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const subject = encodeURIComponent(f.subject.value || 'hi April!');
    const body = encodeURIComponent(f.body.value || '');
    window.location.href = `mailto:aprilz@wustl.edu?subject=${subject}&body=${body}`;
  });

  /* ---------- Sparkle trail (mouse only) ---------- */
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    let last = 0;
    const SHAPES = ['✦', '✿', '•', '✧'];
    document.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - last < 70) return;
      last = now;
      const s = document.createElement('span');
      s.className = 'sparkle';
      s.textContent = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      s.style.left = `${e.clientX + 8}px`;
      s.style.top = `${e.clientY + 8}px`;
      s.style.color = Math.random() > 0.5 ? '#1E9A9A' : '#A8714B';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 800);
    });
  }
})();
