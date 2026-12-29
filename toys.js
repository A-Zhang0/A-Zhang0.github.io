/* april.os toys: everything playable inside the windows. Plain JS, no dependencies.
   Text content stays in index.html; the toys read it from there. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const any = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const C = { teal: '#1E9A9A', deep: '#0E5E63', mint: '#9FDAD3', brown: '#6B4226', tan: '#A8714B', butter: '#F4C95D', cream: '#FBF3E4', ink: '#3A2517', clay: '#D98A6A', green: '#8CBF7F' };
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  /* Sticky note: a to-do list that ticks itself off as visitors play */
  const todos = $$('[data-todo]'); let ticked = [];
  try { ticked = JSON.parse(localStorage.getItem('az-todo')) || []; } catch (e) { /* storage blocked */ }
  const showTodos = () => {
    todos.forEach((b) => { const on = ticked.includes(b.dataset.todo); b.classList.toggle('done', on); b.setAttribute('aria-label', `${$('span', b).textContent}${on ? ' (done)' : ''}`); });
    const all = todos.every((b) => ticked.includes(b.dataset.todo));
    $('.todo-done').textContent = all ? 'you did it all! now say hi ✿' : `${todos.filter((b) => ticked.includes(b.dataset.todo)).length} of ${todos.length} done`;
    return all;
  };
  showTodos();
  const tickOff = (id) => {
    if (ticked.includes(id)) return;
    ticked.push(id); const all = showTodos();
    try { localStorage.setItem('az-todo', JSON.stringify(ticked)); } catch (e) { /* storage blocked */ }
    if (reduced) return;
    const r = $('.sticky').getBoundingClientRect();
    for (let i = 0; i < (all ? 60 : 14); i++) { const s = el(`<span class="pop-bit" aria-hidden="true">${any(['✿', '✦', '♥'])}</span>`); s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + 40}px;color:${any([C.teal, C.tan, C.butter])};--x:${rand(-1, 1) * (all ? 420 : 130)}px;--y:${rand(-1, 0.3) * (all ? 420 : 130)}px`; document.body.append(s); setTimeout(() => s.remove(), 1300); }
  };

  /* One shared animation loop. A toy only ticks while its element is on screen. */
  const loops = new Set();
  let prev = 0;
  const frame = (t) => {
    const dt = Math.min(0.05, (t - prev) / 1000 || 0);
    prev = t;
    loops.forEach((l) => {
      if (!l.el.isConnected) { loops.delete(l); return; }
      if (l.el.getClientRects().length) l.fn(dt, t / 1000);
    });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const loop = (node, fn) => loops.add({ el: node, fn });

  /* Sharp canvas that follows its CSS size. Call at the top of each frame. */
  const fit = (cv) => {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth; const h = cv.clientHeight;
    const c = cv.getContext('2d');
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, w, h };
  };
  const at = (cv, e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const text = (c, s, x, y, size = 18, color = C.ink, align = 'center', font = 'VT323, monospace') => {
    c.font = `${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
  };
  const dot = (c, x, y, r, fill, stroke) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } };
  const line = (c, pts, color, width = 2) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke(); };

  /* ---------- Sound (only ever after a click or key) ---------- */
  let audio = null;
  const sound = () => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio = audio || new Ctx();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  };
  const blip = (f = 660, len = 0.09, vol = 0.035) => {
    const a = sound(); if (!a) return;
    const o = a.createOscillator(); const g = a.createGain();
    o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + len);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + len);
  };

  /* ================= PROJECT ARCADE ================= */
  const CARTS = {
    /* Roadway RAG: change a road, get a cited verdict */
    rag(root) {
      root.innerHTML = `<canvas style="height:128px"></canvas>
        <div class="knobs">
          <label>road width <input type="range" min="14" max="44" value="24" data-r="w"><b></b></label>
          <label>sidewalk <input type="range" min="30" max="72" value="60" data-r="s"><b></b></label>
          <label>cars / day <input type="range" min="500" max="12000" step="500" value="8000" data-r="a"><b></b></label>
          <label class="chk"><input type="checkbox" data-r="c" checked> center line</label>
          <label class="chk"><input type="checkbox" data-r="x"> lose the paperwork</label>
        </div><pre class="verdict" aria-live="polite"></pre>`;
      const v = (k) => $(`[data-r="${k}"]`, root);
      const out = $('.verdict', root);
      const judge = () => {
        const w = +v('w').value; const s = +v('s').value; const a = +v('a').value;
        [['w', `${w} ft`], ['s', `${s} in`], ['a', a.toLocaleString('en-US')]].forEach(([k, t]) => { v(k).nextElementSibling.textContent = t; });
        let r = ['Compliant', '-', 'nothing to complain about'];
        if (v('x').checked) r = ['Insufficient Data', '-', 'not going to guess!'];
        else if (s < 48) r = ['Non-compliant', 'PROWAG R302.2', 'sidewalk is under 48 in'];
        else if (w >= 20 && a >= 6000 && !v('c').checked) r = ['Non-compliant', 'MUTCD 3B.01', 'busy road, no center line'];
        out.textContent = `{ "verdict": "${r[0]}",\n  "rule": "${r[1]}",\n  "why": "${r[2]}" }`;
        out.className = `verdict ${r[0][0]}`;
      };
      root.addEventListener('input', judge); judge();
      const cv = $('canvas', root);
      const cars = Array.from({ length: 12 }, (_, i) => ({ x: Math.random(), l: i % 2, c: any([C.clay, C.butter, C.mint, '#fff']), s: rand(0.12, 0.2) }));
      loop(cv, (dt) => {
        const { c, w, h } = fit(cv);
        const rw = +v('w').value * 2.1; const sw = +v('s').value * 0.38; const y0 = 18 + (h - 18 - rw - sw) / 2;
        c.fillStyle = C.green; c.fillRect(0, 0, w, h);
        for (let i = 0; i < w; i += 46) text(c, i % 92 ? '🌷' : '🌳', i + 14, 12, 16);
        c.fillStyle = '#5C5450'; c.fillRect(0, y0, w, rw);
        c.fillStyle = '#DDD0BC'; c.fillRect(0, y0 + rw, w, sw);
        for (let i = 0; i < w; i += 34) line(c, [[i, y0 + rw], [i, y0 + rw + sw]], '#BBA98F', 1);
        if (v('c').checked) { line(c, [[0, y0 + rw / 2 - 2], [w, y0 + rw / 2 - 2]], C.butter, 2); line(c, [[0, y0 + rw / 2 + 2], [w, y0 + rw / 2 + 2]], C.butter, 2); }
        const n = Math.ceil(+v('a').value / 1000);
        cars.slice(0, n).forEach((k) => {
          k.x = (k.x + dt * k.s) % 1.15;
          const x = (k.l ? k.x : 1.1 - k.x) * w - 20; const y = y0 + rw * (k.l ? 0.75 : 0.25);
          c.fillStyle = k.c; c.beginPath(); c.roundRect(x, y - 6, 24, 12, 4); c.fill();
          c.fillStyle = 'rgba(14,94,99,.6)'; c.fillRect(x + 7, y - 4, 10, 8);
        });
        text(c, '🧍', w * 0.3, y0 + rw + sw / 2, 18);
        if (v('x').checked) text(c, '?   ?   ?', w / 2, h / 2, 60, 'rgba(255,255,255,.85)');
      });
    },

    /* DevFest itinerary planner: a slot machine that respects your budget */
    devfest(root) {
      const DAY = {
        morning: [['🥐', 'bakery crawl', 12], ['🏛️', 'museum', 25], ['🥾', 'sunrise hike', 0], ['🚲', 'bike rental', 18]],
        afternoon: [['🛶', 'kayaking', 35], ['🛍️', 'flea market', 20], ['🌳', 'park nap', 0], ['🎡', 'ferris wheel', 15]],
        evening: [['🍜', 'noodle bar', 22], ['🎻', 'concert', 45], ['🌅', 'free sunset', 0], ['⛸️', 'ice skating', 16]],
      };
      const keys = Object.keys(DAY);
      root.innerHTML = `<div class="reels">${keys.map((k) => `<button type="button" class="reel" data-k="${k}" aria-pressed="false"><small>${k}</small><i>?</i><span>...</span><em>lock</em></button>`).join('')}</div>
        <div class="knobs"><label>budget <input type="range" min="0" max="110" step="5" value="60"><b></b></label></div>
        <div class="kbar"><button type="button" class="pill teal" data-spin>pull the lever</button><output aria-live="polite"></output></div>
        <p class="tip">click a reel to lock a plan you like, then spin the rest around it.</p>`;
      const pick = {}; const budget = $('input', root); const out = $('output', root);
      const reel = (k) => $(`[data-k="${k}"]`, root);
      const show = (k, o) => { $('i', reel(k)).textContent = o[0]; $('span', reel(k)).textContent = o[2] ? `${o[1]} · $${o[2]}` : `${o[1]} · free`; };
      const locked = (k) => reel(k).getAttribute('aria-pressed') === 'true';
      const total = () => keys.reduce((s, k) => s + (pick[k] ? pick[k][2] : 0), 0);
      const label = () => { $('b', root).textContent = `$${budget.value}`; };
      const spin = (silent) => {
        // random plan that still fits what is left after the locked reels
        let left = +budget.value - keys.filter((k) => locked(k) && pick[k]).reduce((s, k) => s + pick[k][2], 0);
        if (left < 0) { out.textContent = 'locked plans are over budget!'; return; }
        const free = keys.filter((k) => !locked(k) || !pick[k]).sort(() => Math.random() - 0.5);
        free.forEach((k) => { pick[k] = any(DAY[k].filter((o) => o[2] <= left)); left -= pick[k][2]; });
        const done = () => { out.textContent = `$${total()} of $${budget.value} spent`; };
        if (silent || reduced) { free.forEach((k) => show(k, pick[k])); done(); return; }
        $('[data-spin]', root).disabled = true;
        free.forEach((k, i) => {
          reel(k).classList.add('spinning');
          const t = setInterval(() => show(k, any(DAY[k])), 70);
          setTimeout(() => {
            clearInterval(t); show(k, pick[k]); reel(k).classList.remove('spinning'); blip(520 + i * 130);
            if (i === free.length - 1) { done(); $('[data-spin]', root).disabled = false; }
          }, 600 + i * 380);
        });
        if (!free.length) $('[data-spin]', root).disabled = false;
      };
      keys.forEach((k) => reel(k).addEventListener('click', () => {
        const on = !locked(k); reel(k).setAttribute('aria-pressed', String(on)); $('em', reel(k)).textContent = on ? 'locked' : 'lock';
      }));
      $('[data-spin]', root).addEventListener('click', () => spin());
      budget.addEventListener('input', label); label(); spin(true);
    },

    /* Capacity: a pretend agent that plans, acts and reports */
    capacity(root) {
      root.innerHTML = '<canvas style="height:216px;cursor:pointer"></canvas><pre class="verdict" aria-live="polite"></pre><p class="tip">click the floor to give it errands. (a toy agent, not the real one)</p>';
      const cv = $('canvas', root); const log = $('pre', root);
      const bot = { x: 0.5, y: 0.5, face: 1 }; let jobs = []; let done = 0; let wait = 0; let says = 'any errands?';
      const KINDS = [['☕', 'coffee'], ['📄', 'paperwork'], ['📞', 'phone call'], ['🐛', 'a bug'], ['📦', 'package'], ['🪴', 'thirsty plant']];
      const say = (s) => { says = s; log.textContent = `> plan: ${jobs.length ? `${jobs.map((j) => j.k[1]).slice(0, 3).join(', then ')}${jobs.length > 3 ? '...' : ''}` : 'wait here cutely'}\n> ${s}\n> errands done: ${done}`; };
      const add = (x, y) => { if (jobs.length < 8) jobs.push({ x, y, k: any(KINDS) }); };
      const replan = () => { let p = bot; const rest = jobs.slice(); jobs = []; while (rest.length) { rest.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); p = rest.shift(); jobs.push(p); } };
      cv.addEventListener('pointerdown', (e) => { const [x, y] = at(cv, e); add(clamp(x / cv.clientWidth, 0.05, 0.95), clamp(y / cv.clientHeight, 0.15, 0.9)); replan(); say('new errand! replanning'); blip(780); });
      add(0.2, 0.3); add(0.8, 0.7); replan(); say('on it');
      loop(cv, (dt, t) => {
        const { c, w, h } = fit(cv);
        for (let i = 0; i < w / 32; i++) for (let j = 0; j < h / 32; j++) { c.fillStyle = (i + j) % 2 ? '#F3E6CF' : '#CBEDE8'; c.fillRect(i * 32, j * 32, 32, 32); }
        const go = jobs[0];
        if (jobs.length) { c.setLineDash([4, 8]); line(c, [[bot.x * w, bot.y * h], ...jobs.map((j) => [j.x * w, j.y * h])], C.tan, 2); c.setLineDash([]); }
        if (wait > 0) wait -= dt;
        else if (go) {
          const dx = (go.x - bot.x) * w; const dy = (go.y - bot.y) * h; const d = Math.hypot(dx, dy); const s = Math.min(d, 150 * dt);
          if (d < 4) { jobs.shift(); done++; wait = 0.5; say(`${go.k[1]}: handled ✓`); } else { bot.x += dx / d * s / w; bot.y += dy / d * s / h; bot.face = dx < 0 ? -1 : 1; }
        }
        jobs.forEach((j) => text(c, j.k[0], j.x * w, j.y * h + Math.sin(t * 4 + j.x * 9) * 3, 26));
        const x = bot.x * w; const y = bot.y * h - Math.abs(Math.sin(t * (go ? 12 : 3))) * 4;
        c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(x, bot.y * h + 18, 18, 5, 0, 0, 7); c.fill();
        c.fillStyle = C.teal; c.strokeStyle = C.brown; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - 17, y - 16, 34, 32, 9); c.fill(); c.stroke();
        c.fillStyle = '#123533'; c.beginPath(); c.roundRect(x - 12, y - 10, 24, 15, 4); c.fill();
        dot(c, x - 5 + bot.face * 2, y - 3, 2.5, '#8EF0E3'); dot(c, x + 5 + bot.face * 2, y - 3, 2.5, '#8EF0E3');
        line(c, [[x, y - 16], [x, y - 24]], C.brown); dot(c, x, y - 26, 4, C.butter, C.brown);
        c.font = '17px VT323, monospace'; const tw = c.measureText(says).width + 16; const bx = clamp(x - tw / 2, 4, w - tw - 4); const by = y > 70 ? y - 56 : y + 26;
        c.fillStyle = '#fff'; c.strokeStyle = C.brown; c.lineWidth = 2; c.beginPath(); c.roundRect(bx, by, tw, 22, 8); c.fill(); c.stroke();
        text(c, says, bx + tw / 2, by + 11, 17);
      });
    },

    /* FloraSense: you against the models at plant ID */
    florasense(root) {
      const P = [['🌵', 'cactus'], ['🌻', 'sunflower'], ['🌷', 'tulip'], ['🌴', 'palm tree'], ['🍀', 'clover'], ['🌹', 'rose'], ['🌲', 'pine'], ['🎋', 'bamboo'], ['🌺', 'hibiscus'], ['🌾', 'rice']];
      let deck; let n; let score; let sharp; let cur; let over;
      root.innerHTML = '<div class="flora"><canvas style="width:200px;height:200px"></canvas><div class="side"></div></div><p class="tip"></p>';
      const cv = $('canvas', root); const side = $('.side', root); const tip = $('.tip', root); const small = document.createElement('canvas');
      const next = () => {
        if (n === 5) return end();
        cur = deck[n++]; sharp = 4; over = false;
        const wrong = P.filter((p) => p !== cur).sort(() => Math.random() - 0.5).slice(0, 3);
        side.innerHTML = [cur, ...wrong].sort(() => Math.random() - 0.5).map((p) => `<button type="button" class="pill">${p[1]}</button>`).join('');
        tip.textContent = `plant ${n} of 5. guess before it comes into focus!`;
        return undefined;
      };
      const end = () => {
        over = true; sharp = 200;
        const bars = [['you', score * 20], ['GPT', 92.5], ['Gemini', 69.4]];
        side.innerHTML = `${bars.map(([a, b]) => `<div class="race"><span>${a}</span><div><i style="width:${b}%"></i></div><b>${b}%</b></div>`).join('')}<button type="button" class="pill teal" data-again>again</button>`;
        tip.textContent = 'model numbers are from our real dashboard. yours is from five emoji.';
      };
      const start = () => { deck = P.slice().sort(() => Math.random() - 0.5); n = 0; score = 0; next(); };
      side.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.again !== undefined) { start(); return; }
        if (over) return;
        over = true; const ok = b.textContent === cur[1]; if (ok) score++;
        blip(ok ? 880 : 180, 0.15); b.classList.add(ok ? 'teal' : 'wrong'); sharp = 200;
        tip.textContent = ok ? 'correct!' : `nope, that was a ${cur[1]}.`;
        setTimeout(next, 1100);
      });
      start();
      loop(cv, (dt) => {
        const { c, w, h } = fit(cv);
        if (!over) sharp = Math.min(40, sharp + dt * 3);
        const s = Math.round(sharp);
        small.width = small.height = s;
        const o = small.getContext('2d');
        o.fillStyle = '#CBEDE8'; o.fillRect(0, 0, s, s); text(o, cur[0], s / 2, s / 2 + s * 0.04, s * 0.72);
        c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, w, h);
      });
    },

    /* MNIST: real k-means centroids (digits.js) guessing your handwriting */
    mnist(root) {
      const D = window.DIGITS;
      const raw = Uint8Array.from(atob(D.pixels), (ch) => ch.charCodeAt(0));
      const cents = D.labels.map((l, i) => Array.from(raw.subarray(i * 196, i * 196 + 196), (p) => p / 255));
      root.innerHTML = `<div class="digit"><div><canvas class="ink" width="224" height="224" role="img" aria-label="Draw a digit here"></canvas><button type="button" class="pill" data-clear>erase</button></div>
        <div><p class="guess" aria-live="polite">draw a number!</p><div class="wall"></div><p class="tip">these 40 ghosts are the averages k-means found in real handwriting. yours goes to whichever is closest.</p></div></div>`;
      const wall = $('.wall', root); const guess = $('.guess', root); const cv = $('.ink', root); const c = cv.getContext('2d', { willReadFrequently: true });
      const paint = (px, node) => { node.width = node.height = 14; const g = node.getContext('2d'); const im = g.createImageData(14, 14); px.forEach((p, i) => { im.data.set([251 - p * 237, 243 - p * 149, 228 - p * 129, 255], i * 4); }); g.putImageData(im, 0, 0); };
      const ghosts = cents.map((p) => { const g = document.createElement('canvas'); paint(p, g); wall.appendChild(g); return g; });
      const clear = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 224, 224); guess.textContent = 'draw a number!'; ghosts.forEach((g) => g.classList.remove('hit')); };
      clear();
      $('[data-clear]', root).addEventListener('click', clear);
      const classify = () => {
        // same prep as MNIST: crop, scale the long side to 20 of 28, center by mass
        const im = c.getImageData(0, 0, 224, 224).data; let x0 = 224; let y0 = 224; let x1 = -1; let y1 = -1; let m = 0; let mx = 0; let my = 0;
        for (let y = 0; y < 224; y++) for (let x = 0; x < 224; x++) { const v = 255 - im[(y * 224 + x) * 4]; if (v > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); m += v; mx += v * x; my += v * y; } }
        if (x1 < 0) return;
        const s = 160 / Math.max(x1 - x0, y1 - y0, 40);
        const big = document.createElement('canvas'); big.width = big.height = 224;
        const g = big.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, 224, 224);
        g.setTransform(s, 0, 0, s, 112 - (mx / m) * s, 112 - (my / m) * s); g.drawImage(cv, 0, 0);
        const d = g.getImageData(0, 0, 224, 224).data; const px = new Float64Array(196);
        for (let y = 0; y < 224; y++) for (let x = 0; x < 224; x++) px[(y >> 4) * 14 + (x >> 4)] += (255 - d[(y * 224 + x) * 4]) / 65280;
        const dist = cents.map((q) => q.reduce((a, p, i) => a + (p - px[i]) ** 2, 0));
        const best = dist.indexOf(Math.min(...dist));
        ghosts.forEach((q, i) => q.classList.toggle('hit', i === best));
        const other = D.labels.map((l, i) => [dist[i], l]).filter((q) => q[1] !== D.labels[best]).sort((a, b) => a[0] - b[0])[0];
        guess.innerHTML = `is it a <b>${D.labels[best]}</b>?${other[0] < dist[best] * 1.12 ? ` <small>(or maybe a ${other[1]})</small>` : ''}`;
      };
      let last = null;
      const pos = (e) => { const [x, y] = at(cv, e); return [x * 224 / cv.clientWidth, y * 224 / cv.clientHeight]; };
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); last = pos(e); line(c, [last, last], '#000', 19); });
      cv.addEventListener('pointermove', (e) => { if (!last) return; const p = pos(e); c.lineJoin = 'round'; line(c, [last, p], '#000', 19); last = p; });
      const up = () => { if (last) { last = null; classify(); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    },

    /* Spooling station: wind the film without snapping it */
    spooling(root) {
      root.innerHTML = '<canvas style="height:236px;cursor:grab;touch-action:none"></canvas><div class="kbar"><button type="button" class="pill teal" data-auto aria-pressed="false">let the motor do it</button><output aria-live="polite"></output></div><p class="tip">drag the big spool around in circles. too fast and the film snaps.</p>';
      const cv = $('canvas', root); const out = $('output', root); const autoB = $('[data-auto]', root);
      let wound = 0; let ang = 0; let vel = 0; let tens = 0; let snap = 0; let auto = false; let last = null; let say = ''; let goal = false;
      const center = () => [cv.clientWidth * 0.7, 132];
      const angle = (e) => { const [x, y] = at(cv, e); const [cx, cy] = center(); return Math.atan2(y - cy, x - cx); };
      const status = (s) => { if (s !== say) { say = s; out.textContent = s; } };
      cv.addEventListener('pointerdown', (e) => { last = angle(e); cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', (e) => { if (last === null) return; const a = angle(e); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; if (!snap && !auto) turn(d); });
      const up = () => { last = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      let acc = 0;
      const turn = (d) => { ang += d; acc += Math.abs(d); if (!goal) wound = Math.min(10, wound + Math.abs(d) / 9); };
      autoB.addEventListener('click', () => { auto = !auto; autoB.setAttribute('aria-pressed', String(auto)); autoB.textContent = auto ? 'stop the motor' : 'let the motor do it'; if (goal) { goal = false; wound = 0; } });
      loop(cv, (dt, t) => {
        const { c, w, h } = fit(cv); const [cx, cy] = center();
        if (auto && !goal) turn(dt * 6.5);
        vel += ((acc / Math.max(dt, 0.001)) - vel) * Math.min(1, dt * 5); acc = 0;
        tens = clamp(vel / 17, 0, 1.3);
        if (snap) { snap -= dt; if (snap <= 0) { snap = 0; wound = 0; vel = 0; } } else if (tens > 1.05 && wound > 0.3) { snap = 1.6; goal = false; blip(140, 0.3, 0.06); }
        if (!snap && wound >= 10 && !goal) { goal = true; auto = false; autoB.textContent = 'wind another'; autoB.setAttribute('aria-pressed', 'false'); blip(990, 0.25); }
        status(snap ? 'SNAP! too fast' : goal ? '10 m wound. ready to spray-coat ✿' : `${wound.toFixed(1)} m of 10`);
        c.fillStyle = '#EADBC2'; c.fillRect(0, 0, w, h); c.fillStyle = C.tan; c.fillRect(0, h - 16, w, 16);
        const lx = w * 0.17; const ly = 80; const r1 = 26 + wound * 4; const r0 = 58 - wound * 3; const rx = w * 0.4; const ry = 180;
        line(c, [[lx, ly], [lx, h - 16]], C.brown, 8); line(c, [[cx, cy], [cx, h - 16]], C.brown, 10); line(c, [[rx, ry], [rx, h - 16]], C.brown, 6);
        const shake = tens > 0.7 ? Math.sin(t * 60) * 2 : 0; const film = tens > 0.8 ? C.clay : C.teal;
        if (snap) { line(c, [[lx, ly + r0], [lx + 40, ly + r0 + 40 + Math.sin(t * 9) * 8]], film, 4); line(c, [[cx, cy + r1], [cx - 50, cy + r1 + 26 + Math.cos(t * 9) * 8]], film, 4); } else line(c, [[lx, ly + r0], [rx, ry + 10 + shake], [cx, cy + r1]], film, 4);
        dot(c, rx, ry, 10, C.butter, C.brown);
        [[lx, ly, r0, -ang * 1.3], [cx, cy, r1, ang]].forEach(([x, y, r, a]) => {
          dot(c, x, y, r + 1, film, C.deep); for (let q = r - 5; q > 18; q -= 5) dot(c, x, y, q, null, 'rgba(255,255,255,.35)');
          dot(c, x, y, 16, C.cream, C.brown); for (let k = 0; k < 3; k++) line(c, [[x, y], [x + Math.cos(a + k * 2.09) * 14, y + Math.sin(a + k * 2.09) * 14]], C.brown, 3);
        });
        const hx = cx + Math.cos(ang) * (r1 + 12); const hy = cy + Math.sin(ang) * (r1 + 12); line(c, [[cx, cy], [hx, hy]], C.brown, 6); dot(c, hx, hy, 9, C.butter, C.brown);
        text(c, 'tension', 12, 14, 17, C.brown, 'left'); c.strokeStyle = C.brown; c.lineWidth = 2; c.strokeRect(66, 7, 90, 13); c.fillStyle = tens > 0.8 ? '#D9583B' : C.teal; c.fillRect(67, 8, 88 * clamp(tens, 0, 1), 11);
      });
    },

    /* Optics: rays as vectors, lens as a matrix */
    optics(root) {
      root.innerHTML = '<canvas style="height:260px;cursor:ew-resize;touch-action:none"></canvas><div class="knobs"><label>lens strength <input type="range" min="45" max="130" value="80"><b></b></label></div><p class="tip" aria-live="polite"></p>';
      const cv = $('canvas', root); const f = $('input', root); const tip = $('.tip', root); let lx = 0.3; let on = false; let said = '';
      const move = (e) => { if (on) lx = clamp(at(cv, e)[0] / cv.clientWidth, 0.16, 0.74); };
      cv.addEventListener('pointerdown', (e) => { on = true; cv.setPointerCapture(e.pointerId); move(e); }); cv.addEventListener('pointermove', move);
      const up = () => { on = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      loop(cv, () => {
        const { c, w, h } = fit(cv); const y0 = h / 2; const ox = 30; const sx = w - 84; const L = lx * w; const F = (175 - f.value) * (sx - ox) / 420;
        $('b', root).textContent = `f = ${Math.round(F)}`;
        c.fillStyle = '#123533'; c.fillRect(0, 0, w, h); line(c, [[0, y0], [w, y0]], 'rgba(142,240,227,.25)', 1);
        const d1 = L - ox; const d2 = sx - L; const ap = 62;
        // [y, slope] -> free space [1 d; 0 1] -> lens [1 0; -1/f 1] -> free space
        const trace = (y, a) => { const yl = y + a * d1; const a2 = a - yl / F; return [yl, a2, yl + a2 * d2]; };
        [[34, C.butter], [-34, '#8EF0E3']].forEach(([y, col]) => { for (let k = -3; k <= 3; k++) { const [yl, a2, ys] = trace(y, (k / 3 * ap - y) / d1); c.globalAlpha = 0.75; line(c, [[ox, y0 - y], [L, y0 - yl], [sx, y0 - yl - a2 * d2]], col, 1.4); c.globalAlpha = 1; dot(c, sx, y0 - ys, 2, col); } });
        c.fillStyle = 'rgba(159,218,211,.45)'; c.strokeStyle = C.mint; c.lineWidth = 2; c.beginPath(); c.ellipse(L, y0, 9 + (f.value - 45) / 9, ap + 6, 0, 0, 7); c.fill(); c.stroke(); text(c, '◂ ▸', L, y0 + ap + 20, 18, C.mint);
        line(c, [[sx, 14], [sx, h - 14]], C.cream, 3);
        const flower = (x, y, s, a) => { c.globalAlpha = a; text(c, '🌷', x, y, Math.abs(s)); c.globalAlpha = 1; };
        flower(16, y0, 44, 1);
        const blur = Math.abs(ap * (1 + d2 / d1 - d2 / F)) * 0.35; const n = blur < 2.5 ? 1 : 14;
        // image on the screen: the same picture smeared over its circle of confusion, upside down
        const size = clamp(44 * d2 / d1, 10, 74);
        c.save(); c.translate(sx + 42, y0); c.rotate(Math.PI); for (let i = 0; i < n; i++) { const r = Math.sqrt(i / n) * Math.min(blur, 40); flower(Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r, size, n === 1 ? 1 : 0.13); } c.restore();
        const s = n === 1 ? 'in focus! (and upside down, that is just how lenses are)' : 'drag the lens until the flower on the right is sharp.';
        if (s !== said) { said = s; tip.textContent = s; if (n === 1 && on) blip(990, 0.15); }
      });
    },
  };

  const screen = $('.tv-screen'); const slot = $('.slot'); const tv = $('.tv'); const carts = $$('.cart'); const docs = $$('.preview article');
  let loaded = null;
  const boot = (id, quick) => {
    loaded = id;
    carts.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.file === id)));
    docs.forEach((d) => { d.hidden = d.dataset.doc !== id; });
    $('.preview').scrollTop = 0;
    slot.style.setProperty('--c', $(`.cart[data-file="${id}"]`).style.getPropertyValue('--c'));
    tv.classList.add('on');
    const go = () => { if (loaded !== id) return; const g = el(`<div class="game g-${id}"></div>`); screen.replaceChildren(g); CARTS[id](g); };
    if (quick || reduced) { go(); return; }
    screen.replaceChildren(el('<div class="static" aria-hidden="true"></div>'));
    blip(330); setTimeout(() => blip(495), 110); setTimeout(() => { if (loaded === id) go(); }, 480);
  };
  carts.forEach((b) => {
    let s = null; let moved = false;
    b.addEventListener('pointerdown', (e) => { s = [e.clientX, e.clientY]; moved = false; if (e.pointerType === 'mouse') b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => {
      if (!s) return; const dx = e.clientX - s[0]; const dy = e.clientY - s[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; b.setPointerCapture(e.pointerId); b.classList.add('held'); }
      b.style.transform = `translate(${dx}px,${dy}px) rotate(${clamp(dx / 14, -14, 14)}deg)`;
    });
    const up = (e) => {
      if (!s) return; s = null; b.classList.remove('held'); b.style.transform = '';
      if (!moved || e.type === 'pointercancel') return;
      const r = tv.getBoundingClientRect();
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom + 10) boot(b.dataset.file);
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('click', (e) => { if (moved) { moved = false; e.preventDefault(); return; } boot(b.dataset.file); });
  });
  $('[data-tv="reset"]').addEventListener('click', () => { if (loaded) boot(loaded); });
  $('#projects').addEventListener('win:open', () => { if (!loaded) boot('mnist', true); });

  /* ================= ABOUT ================= */
  const about = $('#about');
  // each tab can be played or just read
  const setMode = (panel, read) => {
    panel.classList.toggle('plain', read);
    $$('[data-mode]', panel).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mode === 'read') === read)));
    if (!read && panel.id === 'tab-me') refreeze();
  };
  about.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.closest('.tabpanel'), b.dataset.mode === 'read'); });

  /* about me: skate the frost off */
  const rink = $('.rink'); const ice = $('canvas', rink); const skate = $('.skate', rink); let frozen = false; let sk = null; let vx = 0; let vy = 0; let aim = null; let melt = 0; let checkT = 0;
  const refreeze = () => {
    if (!ice.getClientRects().length) return;
    ice.style.opacity = 1; melt = 0; ice.style.pointerEvents = '';
    const { c, w, h } = fit(ice); c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#D9F2EF'); g.addColorStop(0.5, '#B4E1DB'); g.addColorStop(1, '#DDF4F1'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { const x = rand(0, w); const y = rand(0, h); const a = rand(0, 6); c.beginPath(); c.arc(x, y, rand(20, 90), a, a + rand(0.5, 1.6)); c.strokeStyle = '#fff'; c.lineWidth = rand(0.6, 1.8); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) text(c, '❄', rand(20, w - 20), rand(16, h - 16), rand(14, 34), 'rgba(255,255,255,.85)');
    text(c, 'skate here', w / 2, h / 2, 40, C.deep, 'center', "'Glass Antiqua', serif");
    frozen = true; sk = [34, 30]; aim = null; vx = vy = 0;
  };
  const carve = (a, b) => { const c = ice.getContext('2d'); c.globalCompositeOperation = 'destination-out'; line(c, [a, b], '#000', 40); c.globalCompositeOperation = 'source-over'; };
  rink.addEventListener('pointermove', (e) => { aim = at(ice, e); });
  rink.addEventListener('pointerdown', (e) => { aim = at(ice, e); });
  rink.addEventListener('pointerleave', () => { aim = null; });
  $('[data-rink]').addEventListener('click', refreeze);
  loop(ice, (dt) => {
    if (!frozen) refreeze();
    if (melt) return;
    if (aim) { vx += (aim[0] - sk[0]) * dt * 42; vy += (aim[1] - sk[1]) * dt * 42; }
    const dr = Math.exp(-dt * (aim ? 7 : 1.8)); vx *= dr; vy *= dr;
    const n = [clamp(sk[0] + vx * dt, 8, ice.clientWidth - 8), clamp(sk[1] + vy * dt, 8, ice.clientHeight - 8)];
    if (Math.hypot(n[0] - sk[0], n[1] - sk[1]) > 0.3) { fit(ice); carve(sk, n); }
    sk = n;
    skate.style.transform = `translate(${sk[0] - 15}px,${sk[1] - 26}px) scaleX(${vx < 0 ? 1 : -1}) rotate(${clamp(Math.abs(vx) / 40, 0, 18)}deg)`;
    checkT += dt;
    if (checkT > 0.3) {
      checkT = 0; const d = ice.getContext('2d').getImageData(0, 0, ice.width, ice.height).data; let gone = 0; let all = 0;
      for (let i = 3; i < d.length; i += 4 * 97) { all++; if (d[i] < 40) gone++; }
      if (gone / all > 0.22) { melt = 1; tickOff('skate'); ice.style.opacity = 0; ice.style.pointerEvents = 'none'; skate.style.transform = 'translate(-60px,0)'; }
    }
  });

  /* experience: a side-scroller whose blocks are the jobs in the list, oldest first */
  const cardOf = (li) => { const d = document.createElement('div'); d.className = 'lootcard'; d.innerHTML = li.innerHTML; return d; };
  const quest = $('.quest'); const qcv = $('canvas', quest); const qloot = $('.loot', quest);
  const jobs = $$('#tab-exp .entries li').reverse(); const got = new Set(); const keys = {}; const G = 236;
  const me = { x: 70, y: G, v: 0, vy: 0, face: 1 }; const GAP = 330; const bx = (i) => 330 + i * GAP; const END = bx(jobs.length - 1) + 300; let bump = {}; let confetti = [];
  const count = () => { $('[data-q="count"]', quest).textContent = got.size === jobs.length ? 'all found!' : `${got.size}/${jobs.length} blocks`; };
  count();
  const jump = () => { if (me.y >= G) { me.vy = -620; blip(420, 0.12); } };
  const key = (k, on) => { if (k === 'up') { if (on) jump(); } else keys[k] = on; };
  $$('.pad button', quest).forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); key(b.dataset.k, true); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => b.addEventListener(n, () => key(b.dataset.k, false))); b.addEventListener('click', (e) => { if (e.detail === 0) { if (b.dataset.k === 'up') jump(); else me.v = b.dataset.k === 'left' ? -420 : 420; } }); });
  qcv.addEventListener('pointerdown', jump);
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ' ': 'up' };
  document.addEventListener('keydown', (e) => { if (!KEYS[e.key] || !about.classList.contains('active') || !qcv.getClientRects().length || e.target.closest('button, input, textarea')) return; e.preventDefault(); if (KEYS[e.key] !== 'up' || !e.repeat) key(KEYS[e.key], true); });
  document.addEventListener('keyup', (e) => { if (KEYS[e.key]) key(KEYS[e.key], false); });
  window.addEventListener('blur', () => { keys.left = keys.right = false; });
  loop(qcv, (dt, t) => {
    const { c, w, h } = fit(qcv);
    const want = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 260; me.v += (want - me.v) * Math.min(1, dt * 9); if (want) me.face = Math.sign(want);
    me.x = clamp(me.x + me.v * dt, 20, END + 60); me.vy += 1750 * dt; const oldTop = me.y - 50; me.y = Math.min(G, me.y + me.vy * dt); if (me.y >= G) me.vy = Math.min(me.vy, 0);
    jobs.forEach((li, i) => {
      const x = bx(i);
      if (me.vy < 0 && Math.abs(me.x - x) < 34 && oldTop >= 138 && me.y - 50 <= 140) {
        me.vy = 120; bump[i] = 1; blip(got.has(i) ? 300 : 988, 0.16);
        got.add(i); count(); qloot.replaceChildren(cardOf(li));
        for (let k = 0; k < 14; k++) confetti.push({ x, y: 100, vx: rand(-140, 140), vy: rand(-320, -80), c: any([C.teal, C.butter, C.clay, '#fff']) });
      }
      bump[i] = Math.max(0, (bump[i] || 0) - dt * 5);
    });
    const cam = clamp(me.x - w * 0.35, 0, Math.max(0, END + 110 - w));
    c.fillStyle = '#CBEDE8'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { const x = i * 190 - cam * 0.25; dot(c, x, 50 + (i % 3) * 14, 16, '#fff'); dot(c, x + 18, 46 + (i % 3) * 14, 20, '#fff'); dot(c, x + 38, 52 + (i % 3) * 14, 14, '#fff'); }
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#A9D3A0' : '#BFDFAF'; c.beginPath(); c.arc(i * 210 - cam * 0.5, G + 40, 110, Math.PI, 0); c.fill(); }
    c.save(); c.translate(-cam, 0);
    for (let x = Math.floor(cam / 24) * 24; x < cam + w + 24; x += 24) { c.fillStyle = (x / 24) % 2 ? C.tan : '#B9835B'; c.fillRect(x, G, 24, h - G); } c.fillStyle = C.teal; c.fillRect(cam, G, w, 7);
    jobs.forEach((li, i) => {
      const x = bx(i); const y = 104 - (bump[i] || 0) * 12; const done = got.has(i);
      c.fillStyle = done ? '#C9A988' : C.butter; c.strokeStyle = C.brown; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 20, y, 40, 36, 7); c.fill(); c.stroke();
      text(c, done ? '✓' : '?', x, y + 19 + (done ? 0 : Math.sin(t * 5 + i) * 1.5), 30, C.brown);
      line(c, [[x + 110, G], [x + 110, G - 30]], C.brown, 4); const s = $('.date', li).textContent; c.font = '16px VT323, monospace'; const tw = c.measureText(s).width + 14; c.fillStyle = C.cream; c.lineWidth = 2; c.strokeStyle = C.brown; c.beginPath(); c.roundRect(x + 110 - tw / 2, G - 52, tw, 24, 5); c.fill(); c.stroke(); text(c, s, x + 110, G - 40, 16, C.deep);
    });
    line(c, [[END, G], [END, 90]], C.brown, 6); c.fillStyle = C.teal; c.beginPath(); c.moveTo(END + 3, 94); c.lineTo(END + 62, 112 + Math.sin(t * 4) * 3); c.lineTo(END + 3, 132); c.fill(); text(c, 'now', END + 22, 113, 18, '#fff');
    confetti = confetti.filter((k) => k.y < h); confetti.forEach((k) => { k.vy += 700 * dt; k.x += k.vx * dt; k.y += k.vy * dt; c.fillStyle = k.c; c.fillRect(k.x, k.y, 6, 6); });
    // tiny april
    const run = Math.abs(me.v) > 20 && me.y >= G ? Math.sin(t * 18) * 6 : 0; const { x, y } = me; c.save(); c.translate(x, y); c.scale(me.face, 1); const r = (col, a, b, ww, hh) => { c.fillStyle = col; c.fillRect(a, b, ww, hh); };
    r('#201612', -14, -50, 26, 34); r('#F2C9A5', -7, -44, 19, 17); r('#201612', -10, -50, 23, 9); r(C.ink, -2, -38, 6, 2); r(C.ink, 6, -38, 6, 2); r(C.ink, -2, -34, 6, 1.5); r(C.ink, 6, -34, 6, 1.5); r(C.ink, -3, -38, 1.5, 5); r(C.ink, 4, -38, 1.5, 5); r('#C96A55', 4, -30, 4, 1.5);
    r(C.teal, -9, -27, 19, 15); r('#fff', -9, -21, 19, 3); r(C.brown, -8 + run / 2, -12, 6, 12); r(C.brown, 3 - run / 2, -12, 6, 12); c.restore(); c.restore();
  });

  /* leadership: capsule machine */
  const gacha = $('.gacha'); const roles = $$('#tab-lead .entries li'); const globe = $('.globe', gacha); const caps = $('.caps', gacha); const gl = $('.loot', gacha); const cc = [C.teal, C.butter, C.clay, C.mint, C.tan];
  let left = roles.map((_, i) => i); let busy = false; let turns = 0;
  globe.innerHTML = Array.from({ length: 16 }, (_, i) => `<i class="cap" style="--c:${cc[i % 5]};left:${6 + (i % 5) * 18 + (i % 2) * 4}%;bottom:${Math.floor(i / 5) * 19 + (i % 3) * 3}%;transform:rotate(${i * 47}deg)"></i>`).join('');
  $('.knob', gacha).addEventListener('click', () => {
    if (busy) return; busy = true;
    if (!left.length) { left = roles.map((_, i) => i); caps.replaceChildren(); }
    const i = left.splice(Math.floor(Math.random() * left.length), 1)[0]; $('.knob i', gacha).style.transform = `rotate(${++turns * 180}deg)`; globe.classList.add('rattle'); blip(240, 0.08); setTimeout(() => blip(280, 0.08), 150);
    const drop = el(`<i class="cap drop" style="--c:${cc[i]}"></i>`); $('.chute', gacha).replaceChildren(drop);
    setTimeout(() => {
      globe.classList.remove('rattle'); drop.classList.add('open'); blip(880, 0.15); const show = () => gl.replaceChildren(cardOf(roles[i])); show();
      const b = el(`<button type="button" class="capbtn" aria-label="${$('b', roles[i]).textContent.replace(/"/g, '')}"><i class="cap" style="--c:${cc[i]}"></i></button>`); b.addEventListener('click', show); caps.append(b);
      $('[data-g="count"]', gacha).textContent = left.length ? `${roles.length - left.length} of ${roles.length} collected` : 'full set! turn again to start over'; busy = false;
    }, reduced ? 50 : 1000);
  });

  /* skills: pinback buttons with physics */
  const box = $('.pinbox'); let grav = true; let pins = [];
  $$('#tab-skills .badges').forEach((g, k, all) => $$('span', g).forEach((s, i) => { const e = el(`<div class="pin" style="--c:${(k === all.length - 1 ? [C.tan, C.brown, '#C07552'] : [C.teal, C.deep, '#2F8C86'])[i % 3]}"><i>${s.dataset.i}</i><span></span></div>`); $('span', e).textContent = s.textContent; box.append(e); pins.push({ e, r: 39, x: 0, y: 0, vx: 0, vy: 0, a: rand(-20, 20), placed: false }); }));
  pins.forEach((p) => {
    p.e.addEventListener('pointerdown', (e) => { p.held = at(box, e); p.e.setPointerCapture(e.pointerId); p.vx = p.vy = 0; p.e.style.zIndex = 2; });
    p.e.addEventListener('pointermove', (e) => { if (p.held) p.held = at(box, e); });
    const up = () => { p.held = null; p.e.style.zIndex = ''; }; p.e.addEventListener('pointerup', up); p.e.addEventListener('pointercancel', up);
  });
  $('[data-pins="shake"]').addEventListener('click', () => { pins.forEach((p) => { p.vx += rand(-700, 700); p.vy += rand(-900, -300); }); blip(200, 0.1); });
  $('[data-pins="grav"]').addEventListener('click', (e) => { grav = !grav; e.target.textContent = grav ? 'turn off gravity' : 'turn on gravity'; if (!grav) pins.forEach((p) => { p.vx += rand(-90, 90); p.vy += rand(-120, -20); }); });
  loop(box, (dt) => {
    const w = box.clientWidth; const h = box.clientHeight; const pr = pins[0].e.offsetWidth / 2; pins.forEach((p) => { p.r = pr; });
    pins.forEach((p, i) => { if (!p.placed) { p.placed = true; p.x = rand(45, w - 45); p.y = -30 - i * 26; } });
    pins.forEach((p) => {
      if (p.held) { p.vx = (p.held[0] - p.x) * 14; p.vy = (p.held[1] - p.y) * 14; } else if (grav) p.vy += 1300 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.vx * dt * 1.2;
      const damp = Math.exp(-dt * (grav ? 0.5 : 0.05)); p.vx *= damp; p.vy *= damp;
    });
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i]; const b = pins[j]; const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; const o = a.r + b.r - d;
        if (o > 0) { const nx = dx / d; const ny = dy / d; const q = o / 2; a.x -= nx * q; a.y -= ny * q; b.x += nx * q; b.y += ny * q; const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const J = rv * 0.7; a.vx += J * nx; a.vy += J * ny; b.vx -= J * nx; b.vy -= J * ny; } }
      }
      pins.forEach((p) => { if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.55; } if (p.x > w - p.r) { p.x = w - p.r; p.vx = -Math.abs(p.vx) * 0.55; } if (p.y > h - p.r) { p.y = h - p.r; p.vy = -Math.abs(p.vy) * 0.4; p.vx *= 0.96; } if (!grav && p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) * 0.8; } });
    }
    pins.forEach((p) => { p.e.style.transform = `translate(${(p.x - p.r).toFixed(1)}px,${(p.y - p.r).toFixed(1)}px) rotate(${p.a.toFixed(1)}deg)`; });
  });


  /* ================= POP-UP BOOKS ================= */
  const L = (i, s) => `<g class="pl" style="--i:${i}">${s}</g>`;
  const S = `stroke="${C.brown}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const tick = (root, sel, cls, ms) => { const n = $(sel, root); n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); if (ms) setTimeout(() => n.classList.remove(cls), ms); };
  const BOOK = {
    'Anna Karenina': { sky: '#C8DDE3', hint: 'click the train', svg: L(0, many(7, (i) => `<path d="M${20 + i * 62} 214l22-${70 + (i % 3) * 16}l22 ${70 + (i % 3) * 16}z" fill="#8FB5AE" ${S}/>`)) + L(1, `<path d="M10 214h420" ${S} stroke-width="5"/><g class="train" data-hit><path d="M120 170h70v38h-70zM196 176h60v32h-60zM262 176h60v32h-60z" fill="${C.teal}" ${S}/><path d="M92 184h30v24h-36z" fill="${C.brown}" ${S}/><path d="M100 184v-20h12v20" fill="${C.butter}" ${S}/><g fill="${C.butter}">${many(5, (i) => `<rect x="${204 + i * 24 + (i > 1 ? 8 : 0)}" y="183" width="12" height="10"/>`)}<rect x="134" y="178" width="18" height="14"/></g>${many(7, (i) => `<circle cx="${102 + i * 34}" cy="210" r="7" fill="${C.cream}" ${S}/>`)}<g class="steam" fill="#fff"><circle cx="106" cy="154" r="8"/><circle cx="116" cy="140" r="11"/><circle cx="130" cy="124" r="14"/></g></g>`) + many(26, (i) => `<circle class="snow" style="--d:${-(i * 0.37) % 5}s" cx="${(i * 71) % 440}" cy="0" r="${2 + (i % 3)}" fill="#fff"/>`),
      act: (r, say) => { tick(r, '.train', 'go', 2600); blip(520, 0.3); setTimeout(() => blip(415, 0.4), 60); say('moscow to st. petersburg, 800-ish pages, no regrets.'); } },
    Perfume: { sky: '#F0DCC2', hint: 'squeeze the atomizer', svg: L(0, many(9, (i) => `<rect x="${10 + i * 48}" y="${124 - (i % 4) * 16}" width="42" height="${100 + (i % 4) * 16}" fill="${i % 2 ? '#D3AE88' : '#C99B73'}" ${S}/><rect x="${24 + i * 48}" y="${140 - (i % 4) * 16}" width="12" height="16" fill="${C.butter}"/>`)) + L(1, `<path d="M180 120h76c14 20 24 42 24 62 0 22-14 32-62 32s-62-10-62-32c0-20 10-42 24-62z" fill="${C.mint}" ${S}/><path d="M164 176c20-8 88 8 108 0 2 26-10 32-54 32s-56-8-54-32z" fill="${C.teal}" opacity=".75"/><path d="M196 104h44v16h-44z" fill="${C.butter}" ${S}/><path d="M240 110c30-12 44 0 58 12" fill="none" ${S}/><g class="bulb" data-hit><ellipse cx="318" cy="134" rx="26" ry="18" fill="${C.clay}" ${S}/></g><path d="M196 108h-16" ${S} stroke-width="6"/>`) + '<g class="mist"></g>',
      act: (r, say) => { tick(r, '.bulb', 'sq', 250); const m = $('.mist', r); m.innerHTML = many(18, (i) => `<circle cx="176" cy="108" r="${rand(3, 9)}" fill="${any([C.teal, C.butter, C.clay, '#fff'])}" style="--x:${rand(-170, -30)}px;--y:${rand(-80, 60)}px;--d:${i * 0.02}s"/>`); blip(1400, 0.05, 0.02); say(`you smell ${any(['wet cobblestones', 'orange blossom', 'an old library', 'warm bread', 'rosin and velvet', 'someone else entirely'])}, ${any(['a little smoke', 'fresh ink', 'rain', 'sea salt'])} and trouble.`); } },
    'Geek Love': { sky: '#F6D9A8', hint: 'open the tent', svg: L(0, `<path d="M20 90c60 24 340 24 400 0" fill="none" ${S}/>${many(10, (i) => `<path d="M${36 + i * 40} ${97 + Math.sin(i / 3) * 9}l12 20l12-20z" fill="${i % 2 ? C.teal : C.clay}"/>`)}`) + L(1, `<path d="M220 40L70 130h300z" fill="${C.cream}" ${S}/>${many(4, (i) => `<path d="M220 40L${90 + i * 75} 130h${i < 3 ? 36 : 30}z" fill="${C.clay}"/>`)}<path d="M80 130h280v84H80z" fill="#4A2A1C" ${S}/><g class="eyes">${many(3, (i) => `<g transform="translate(${180 + i * 40} ${168 - (i % 2) * 14})"><circle r="7" cx="-8" fill="#fff"/><circle r="7" cx="8" fill="#fff"/><circle r="3" cx="-7" fill="#000"/><circle r="3" cx="9" fill="#000"/></g>`)}</g><g data-hit><g class="cur l">${many(4, (i) => `<path d="M${80 + i * 35} 130h35v84h-35z" fill="${i % 2 ? C.cream : C.teal}" ${S}/>`)}</g><g class="cur r">${many(4, (i) => `<path d="M${220 + i * 35} 130h35v84h-35z" fill="${i % 2 ? C.teal : C.cream}" ${S}/>`)}</g></g><path d="M220 40v-24l26 9-26 9" fill="${C.butter}" ${S}/>`),
      act: (r, say) => { const o = $('.stage', r) || r; const on = o.classList.toggle('opened'); blip(on ? 660 : 330, 0.15); say(on ? 'step right up! the binewski family sees you too.' : 'show\'s over. for now.'); } },
    'East of Eden': { sky: '#F3DDA0', hint: 'shake the tree', svg: L(0, `<path d="M0 214c60-70 120-60 170-20 60-70 170-80 270 20z" fill="#C9A45C" ${S}/>`) + L(1, `<g class="tree" data-hit><path d="M208 214c8-40 4-60-10-84h44c-14 24-16 44-8 84z" fill="${C.brown}"/><circle cx="170" cy="100" r="42" fill="#7FAE73" ${S}/><circle cx="268" cy="100" r="44" fill="#7FAE73" ${S}/><circle cx="220" cy="66" r="50" fill="#8CBF7F" ${S}/></g><g class="apples">${many(9, (i) => `<circle cx="${148 + (i * 53) % 150}" cy="${50 + (i * 37) % 76}" r="8" fill="#C8503C" ${S} stroke-width="2"/>`)}</g>`),
      act: (r, say) => { tick(r, '.tree', 'shake', 500); const a = $$('.apples circle:not(.fall)', r).slice(0, 2); a.forEach((x) => { x.style.setProperty('--f', `${206 - x.getAttribute('cy')}px`); x.classList.add('fall'); }); blip(200, 0.1); const n = $$('.apples circle:not(.fall)', r).length; if (!n) setTimeout(() => $$('.apples circle', r).forEach((x) => x.classList.remove('fall')), 1500); say(n ? `${9 - n} apples down. timshel: thou mayest keep shaking.` : 'all nine! the tree is growing them back.'); } },
    'Slaughterhouse-Five': { sky: '#BFD9DB', hint: 'click the clock', svg: L(0, many(24, (i) => `<text x="${(i * 97) % 430 + 6}" y="${(i * 41) % 180 + 20}" font-size="16" fill="#fff">✦</text>`)) + L(1, `<path d="M150 214l18-40h104l18 40z" fill="${C.tan}" ${S}/><g data-hit><circle cx="220" cy="112" r="74" fill="${C.cream}" ${S}/>${many(12, (i) => `<path d="M220 46v10" transform="rotate(${i * 30} 220 112)" ${S}/>`)}<path class="hand h1" d="M220 112V76" ${S} stroke-width="7"/><path class="hand h2" d="M220 112V58" ${S} stroke="${C.teal}" stroke-width="4"/><circle cx="220" cy="112" r="6" fill="${C.brown}"/></g>`) + L(2, `<path d="M156 196h128v26H156z" fill="#123533" ${S}/><text class="year" x="220" y="215" text-anchor="middle" font-size="20" font-family="VT323" fill="#8EF0E3">NOW</text>`),
      act: (r, say) => { const y = any([['1944', 'lost in the snow in luxembourg'], ['1945', 'dresden'], ['1967', 'aboard a flying saucer'], ['1948', 'a veterans\' hospital'], ['1976', 'chicago'], ['1922', 'being born in ilium']]); $('.h1', r).style.transform = `rotate(${rand(700, 2000)}deg)`; $('.h2', r).style.transform = `rotate(${rand(-3000, -900)}deg)`; $('.year', r).textContent = y[0]; blip(rand(300, 900), 0.2); r.goes = (r.goes || 0) + 1; say(`you have come unstuck in time. it's ${y[0]}: ${y[1]}. so it goes${r.goes > 1 ? ` (x${r.goes})` : ''}.`); } },
    'The Count of Monte Cristo': { sky: '#28505A', hint: 'dig (keep clicking the wall)', svg: L(0, `<circle cx="330" cy="60" r="26" fill="${C.butter}"/><path d="M0 150c40-14 70 14 110 0s70 14 110 0 70 14 110 0 70 14 110 0v70H0z" fill="${C.teal}"/><path d="M210 146l14-34h50l16 34z" fill="${C.brown}"/><path d="M248 112V52l36 44h-36" fill="${C.cream}" ${S}/>`) + L(1, `<g data-hit class="bricks">${many(28, (i) => { const y = Math.floor(i / 7); return `<rect x="${(i % 7) * 64 - (y % 2) * 14}" y="${18 + y * 50}" width="62" height="48" rx="5" fill="${['#A98B73', '#9A7C66', '#B59880'][i % 3]}" ${S}/>`; })}</g>`),
      act: (r, say) => { const b = $$('.bricks rect:not(.out)', r); if (!b.length) { $$('.bricks rect', r).forEach((x) => x.classList.remove('out')); say('back in the château d\'if. sorry.'); return; } b.sort(() => Math.random() - 0.5).slice(0, 4).forEach((x) => x.classList.add('out')); blip(130, 0.12, 0.06); const n = $$('.bricks rect:not(.out)', r).length; const yrs = 14 - n / 2; say(n ? `year ${yrs} of 14. scrape, scrape.` : 'free! time for approximately 1,000 pages of revenge.'); } },
    'Moby-Dick': { sky: '#B8DCDD', hint: 'find the whale. click the waves', svg: L(0, `<path d="M300 92h84l-14 26h-58z" fill="${C.brown}"/><path d="M340 92V26M340 32c26 10 26 40 0 52z" fill="${C.cream}" ${S}/>`) + `<g class="whale"><path d="M-46 40c0-40 24-52 50-52 30 0 46 20 46 52z" fill="#fff" ${S}/><circle cx="-24" cy="16" r="3.5" fill="${C.ink}"/><path d="M-38 28c10 6 20 6 28 2" fill="none" ${S}/><path d="M4-14c-2-18-16-22-22-16M4-14c2-18 16-22 22-16" fill="none" stroke="${C.teal}" stroke-width="4" stroke-linecap="round"/></g>` + many(3, (j) => L(j + 1, `<path d="M0 ${128 + j * 30}${many(8, () => 'q14-20 28 0t28 0')}V222H0z" fill="${[C.mint, '#55BDB8', C.teal][j]}" ${S}/>`)) + `<g class="spots">${many(6, (i) => `<rect data-hit data-n="${i}" x="${(i % 3) * 147}" y="${106 + Math.floor(i / 3) * 57}" width="146" height="57" fill="transparent"/>`)}</g>`,
      act: (r, say, hit) => { if (r.spot === undefined) r.spot = Math.floor(rand(0, 6)); const k = +(hit.dataset.n || 0); const w = $('.whale', r); r.tries = (r.tries || 0) + 1; if (k === r.spot) { w.style.transform = `translate(${(k % 3) * 147 + 73}px,${96 + Math.floor(k / 3) * 44}px)`; w.classList.add('up'); tickOff('whale'); blip(170, 0.5, 0.06); say(`thar she blows! found in ${r.tries} ${r.tries === 1 ? 'try' : 'tries'}. ahab took 135 chapters.`); r.tries = 0; r.spot = undefined; setTimeout(() => w.classList.remove('up'), 1900); } else { blip(260, 0.06); say((k % 3) === (r.spot % 3) ? 'very close. call me ishmael.' : r.spot % 3 < k % 3 ? 'just water. try further left.' : 'just water. try further right.'); } } },
    'The Stepford Wives': { sky: '#F7DFD2', hint: 'one of them is glitching. which?', svg: L(0, many(4, (i) => `<path d="M${8 + i * 108} 100l50-34 50 34v114h-100z" fill="${i % 2 ? C.mint : C.cream}" ${S}/>`)) + L(1, many(6, (i) => `<g class="wife" data-hit data-n="${i}" transform="translate(${42 + i * 71} 132)"><path d="M-24 82c0-40 10-52 24-52s24 12 24 52z" fill="${[C.teal, C.butter, C.clay][i % 3]}" ${S}/><path d="M-11 82c0-22 2-34 11-34s11 12 11 34z" fill="#fff"/><circle r="24" fill="${C.brown}"/><circle r="17" cy="3" fill="#F6D5B8"/><g class="face"><circle cx="-6" cy="1" r="2" fill="${C.ink}"/><circle cx="6" cy="1" r="2" fill="${C.ink}"/><path d="M-7 9q7 6 14 0" fill="none" stroke="#B8402E" stroke-width="2.5" stroke-linecap="round"/></g></g>`)),
      init: (r) => { const f = $$('.face', r); f.forEach((x) => x.classList.remove('odd')); r.odd = Math.floor(rand(0, 6)); f[r.odd].classList.add('odd'); },
      act: (r, say, hit) => { const ok = +hit.dataset.n === r.odd; blip(ok ? 990 : 220, 0.15); r.wins = (r.wins || 0) + (ok ? 1 : 0); say(ok ? `caught her. she's been replaced. (${r.wins} so far)` : '"i just love my kitchen." wrong one, she\'s fine. probably.'); if (ok) BOOK['The Stepford Wives'].init(r); } },
  };
  const spines = $$('.spine'); const pop = $('.popup'); const stage = $('.stage', pop); const shelfwin = $('.shelfwin'); let book = null;
  const say = (s) => { $('[data-b="status"]').textContent = s; };
  const closeBook = () => { pop.hidden = true; shelfwin.classList.remove('reading'); spines.forEach((x) => x.setAttribute('aria-pressed', 'false')); $('[data-b="title"]').textContent = 'pick a book'; $('[data-b="author"]').textContent = 'favorites on the left, current reads on the right'; say(''); };
  spines.forEach((s) => s.addEventListener('click', () => {
    const [title, author, status] = s.dataset.book.split('|'); book = BOOK[title];
    spines.forEach((x) => x.setAttribute('aria-pressed', String(x === s)));
    $('[data-b="title"]').textContent = title; $('[data-b="author"]').textContent = `by ${author} · ${status}`; say(book.hint);
    stage.className = 'stage';
    stage.replaceChildren(el(`<div class="spread"><svg viewBox="0 0 440 222" style="background:${book.sky}">${book.svg}</svg><div class="pages" aria-hidden="true"></div><button type="button" class="pill teal poke">${book.hint}</button></div>`));
    pop.hidden = false; shelfwin.classList.add('reading'); $('.win-body.shelfwin').scrollTop = 0; blip(360, 0.06);
    const root = $('.spread', stage); if (book.init) book.init(root);
    const poke = $('.poke', root); if ($$('[data-hit]', root).length > 1) poke.remove(); // several targets: pick with the pointer or keyboard
    $$('[data-hit]', root).forEach((h, i, all) => { if (all.length > 1) { h.setAttribute('tabindex', '0'); h.setAttribute('role', 'button'); h.setAttribute('aria-label', `spot ${i + 1}`); } });
    const hit = (t) => { const h = t.closest('[data-hit], .poke'); if (h) book.act(root, say, h); };
    root.addEventListener('click', (e) => hit(e.target));
    root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hit]')) { e.preventDefault(); hit(e.target); } });
  }));
  $('.popclose').addEventListener('click', closeBook);

  /* ================= VIOLIN ================= */
  const fid = $('.fiddle'); const vsay = $('[data-v="say"]'); const STR = [['G', 196], ['D', 293.66], ['A', 440], ['E', 659.25]]; const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; const BASE = [7, 14, 21, 28];
  const TUNE = [[1, 0], [1, 0], [2, 0], [2, 0], [2, 2], [2, 2], [2, 0], [1, 5], [1, 5], [1, 4], [1, 4], [1, 2], [1, 2], [1, 0]];
  let bow = null; let voice = null; let lesson = -1; let ring = [0, 0, 0, 0]; let roses = [];
  const geo = () => { const w = fid.clientWidth; const h = fid.clientHeight; return { w, h, x: (i) => w / 2 + (i - 1.5) * Math.min(62, w / 6), top: 44, step: (h - 130) / 7 }; };
  const place = ([x, y]) => { const g = geo(); let s = 0; for (let i = 1; i < 4; i++) if (Math.abs(x - g.x(i)) < Math.abs(x - g.x(s))) s = i; return { s, n: clamp(Math.round((y - g.top) / g.step), 0, 7), x, y }; };
  const pluck = (i, semi = 0) => {
    const a = sound(); if (!a) return; const sr = a.sampleRate; const len = Math.floor(sr * 1.8); const buf = a.createBuffer(1, len, sr); const out = buf.getChannelData(0); const period = Math.round(sr / (STR[i][1] * 2 ** (semi / 12))); const rg = new Float32Array(period).map(() => Math.random() * 2 - 1);
    for (let k = 0; k < len; k++) { const j = k % period; out[k] = rg[j]; rg[j] = 0.996 * 0.5 * (rg[j] + rg[(j + 1) % period]); }
    const src = a.createBufferSource(); const g = a.createGain(); g.gain.value = 0.28; src.buffer = buf; src.connect(g).connect(a.destination); src.start(); ring[i] = 1;
  };
  const startVoice = () => {
    const a = sound(); if (!a) return; const o = a.createOscillator(); const lfo = a.createOscillator(); const dep = a.createGain(); const lp = a.createBiquadFilter(); const body = a.createBiquadFilter(); const g = a.createGain();
    o.type = 'sawtooth'; lfo.frequency.value = 5.6; dep.gain.value = 9; lfo.connect(dep).connect(o.detune); lp.type = 'lowpass'; lp.frequency.value = 2600; body.type = 'peaking'; body.frequency.value = 480; body.gain.value = 7; g.gain.value = 0;
    o.connect(lp).connect(body).connect(g).connect(a.destination); o.start(); lfo.start(); voice = { o, lfo, g, a };
  };
  const stopVoice = () => { if (!voice) return; const { o, lfo, g, a } = voice; g.gain.cancelScheduledValues(a.currentTime); g.gain.setTargetAtTime(0, a.currentTime, 0.06); o.stop(a.currentTime + 0.5); lfo.stop(a.currentTime + 0.5); voice = null; };
  const goal = () => { vsay.textContent = lesson >= 0 ? `note ${lesson + 1} of ${TUNE.length}: follow the glowing dot` : vsay.textContent; };
  const bowTo = (p, fresh) => {
    const changed = fresh || !bow || bow.s !== p.s || bow.n !== p.n; bow = p;
    if (!changed) return;
    if (voice) { voice.o.frequency.setTargetAtTime(STR[p.s][1] * 2 ** (p.n / 12), voice.a.currentTime, fresh ? 0.001 : 0.025); voice.g.gain.setTargetAtTime(0.11, voice.a.currentTime, 0.05); }
    if (lesson < 0) { vsay.textContent = `♪ ${NAMES[(BASE[p.s] + p.n) % 12]}`; return; }
    if (TUNE[lesson][0] === p.s && TUNE[lesson][1] === p.n) { lesson++; if (lesson === TUNE.length) { lesson = -1; vsay.textContent = 'bravo!! encore!!'; tickOff('song'); $('[data-v="learn"]').textContent = 'play it again'; roses = Array.from({ length: 22 }, () => ({ x: rand(0, fid.clientWidth), y: rand(-260, -10), v: rand(110, 220) })); } else goal(); }
  };
  fid.addEventListener('pointerdown', (e) => { fid.setPointerCapture(e.pointerId); stopVoice(); startVoice(); bowTo(place(at(fid, e)), true); });
  fid.addEventListener('pointermove', (e) => { if (bow) bowTo(place(at(fid, e)), false); });
  const lift = () => { bow = null; stopVoice(); }; fid.addEventListener('pointerup', lift); fid.addEventListener('pointercancel', lift);
  $('[data-v="learn"]').addEventListener('click', (e) => { lesson = lesson < 0 ? 0 : -1; e.target.textContent = lesson < 0 ? 'teach me a song' : 'stop the lesson'; if (lesson < 0) vsay.textContent = 'free play'; goal(); });
  document.addEventListener('keydown', (e) => { if (!$('#violin').classList.contains('active') || $('#violin').hidden || e.repeat || e.ctrlKey || e.metaKey || e.target.closest('input, textarea')) return; const i = 'gdae'.indexOf(e.key.toLowerCase()); if (i >= 0 && e.key.length === 1) { pluck(i); vsay.textContent = `♪ ${STR[i][0]} (plucked)`; } });
  loop(fid, (dt, t) => {
    const { c, w, h } = fit(fid); const g = geo(); const half = Math.min(125, w * 0.34);
    c.clearRect(0, 0, w, h);
    const wood = c.createLinearGradient(0, 0, w, h); wood.addColorStop(0, '#C98A58'); wood.addColorStop(1, '#8A5030');
    c.fillStyle = wood; c.strokeStyle = C.brown; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, 120); c.bezierCurveTo(w * 0.98, 90, w * 0.98, h * 0.55, w * 0.86, h * 0.6); c.bezierCurveTo(w * 0.8, h * 0.68, w * 1.02, h * 0.72, w * 0.99, h + 30); c.lineTo(w * 0.01, h + 30); c.bezierCurveTo(-w * 0.02, h * 0.72, w * 0.2, h * 0.68, w * 0.14, h * 0.6); c.bezierCurveTo(w * 0.02, h * 0.55, w * 0.02, 90, w / 2, 120); c.fill(); c.stroke();
    text(c, 'ʃ', w * 0.13, h * 0.8, 92, '#3A1C10', 'center', 'Georgia, serif'); c.save(); c.translate(w * 0.87, h * 0.8); c.scale(-1, 1); text(c, 'ʃ', 0, 0, 92, '#3A1C10', 'center', 'Georgia, serif'); c.restore();
    c.fillStyle = '#2C1A12'; c.beginPath(); c.moveTo(w / 2 - half * 0.86, 0); c.lineTo(w / 2 + half * 0.86, 0); c.lineTo(w / 2 + half, h - 74); c.lineTo(w / 2 - half, h - 74); c.fill(); c.fillStyle = C.cream; c.fillRect(w / 2 - half * 0.88, g.top - 14, half * 1.76, 6);
    [2, 4, 5, 7].forEach((n) => { line(c, [[w / 2 - half * 0.9, g.top + n * g.step], [w / 2 + half * 0.9, g.top + n * g.step]], 'rgba(159,218,211,.35)', 1.5); });
    STR.forEach(([n], i) => {
      const x = g.x(i); const on = bow && bow.s === i; ring[i] *= Math.exp(-dt * 2.5); const amp = on ? 3.4 : ring[i] * 4; c.beginPath(); c.moveTo(x, g.top - 14); for (let y = g.top - 14; y <= h - 24; y += 5) c.lineTo(x + Math.sin((y - g.top) / (h - 60) * Math.PI) * Math.sin(t * 70 + y) * amp, y); c.strokeStyle = on ? '#fff' : '#DDD2C2'; c.lineWidth = 3.6 - i * 0.7; c.stroke(); text(c, n, x, 14, 24, C.butter);
    });
    if (lesson >= 0) { const [s, n] = TUNE[lesson]; const y = g.top + n * g.step; dot(c, g.x(s), y, 15 + Math.sin(t * 6) * 4, 'rgba(244,201,93,.45)'); dot(c, g.x(s), y, 11, C.butter, C.brown); }
    if (bow) dot(c, g.x(bow.s), g.top + bow.n * g.step, 9, C.teal, '#fff');
    const by = h - 48; const sway = bow ? Math.sin(t * 3.2) * w * 0.16 : w * 0.1; c.save(); c.translate(w / 2 + sway, by); c.rotate(bow ? (bow.s - 1.5) * 0.07 : 0.03); line(c, [[-w * 0.46, 0], [w * 0.46, 0]], '#FFF6E2', 4); line(c, [[-w * 0.46, 0], [-w * 0.44, -10], [w * 0.46, -13]], C.brown, 5); c.fillStyle = C.ink; c.fillRect(w * 0.4, -14, 18, 16); c.restore();
    roses = roses.filter((r) => r.y < h + 20); roses.forEach((r) => { r.y += r.v * dt; text(c, '🌹', r.x, r.y, 26); });
  });

  /* ================= K-MEANS SHEEP ================= */
  const km = $('[data-kmeans]'); const kcv = $('canvas', km); const kst = $('[data-km="status"]', km); const WOOL = ['#7FD0C8', '#E0A06E', '#F4C95D', '#C58FB0', '#9DB8E8', '#B5D66F']; let k = 3; let sheep = []; let flags = []; let run = false; let runT = 0; let iter = 0; let hold = -1;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2; const mk = (x, y) => ({ x: clamp(x, 0.03, 0.97), y: clamp(y, 0.08, 0.94), p: rand(0, 6), hop: 0, l: -1 });
  const flock = () => { sheep = []; const spots = []; for (let q = 0; q < k; q++) { let cx; let cy; let tries = 0; do { cx = rand(0.12, 0.88); cy = rand(0.22, 0.82); } while (tries++ < 60 && spots.some((o) => Math.hypot(o[0] - cx, o[1] - cy) < 0.36)); spots.push([cx, cy]); for (let i = 0; i < Math.round(66 / k); i++) sheep.push(mk(cx + gauss() * 0.06, cy + gauss() * 0.09)); } flags = Array.from({ length: k }, (_, i) => ({ x: (i + 1) / (k + 1), y: 0.5 })); run = false; iter = 0; };
  const near = (p) => flags.reduce((b, f, i) => (d2(p, f) < d2(p, flags[b]) ? i : b), 0);
  flock();
  $('[data-km="reset"]', km).addEventListener('click', flock);
  $('[data-km="less"]', km).addEventListener('click', () => { k = Math.max(2, k - 1); flock(); }); $('[data-km="more"]', km).addEventListener('click', () => { k = Math.min(6, k + 1); flock(); });
  $('[data-km="step"]', km).addEventListener('click', () => { // k-means++ seeding, then iterate in the loop below
    flags = [{ ...any(sheep) }]; while (flags.length < k) { const w = sheep.map((s) => Math.min(...flags.map((f) => d2(s, f)))); let r = Math.random() * w.reduce((a, b) => a + b, 0); let i = 0; while ((r -= w[i]) > 0 && i < sheep.length - 1) i++; flags.push({ x: sheep[i].x, y: sheep[i].y }); }
    flags = flags.map((f) => ({ x: f.x, y: f.y })); run = true; runT = 0.5; iter = 0;
  });
  const kpos = (e) => { const [x, y] = at(kcv, e); return { x: x / kcv.clientWidth, y: y / kcv.clientHeight }; };
  kcv.addEventListener('pointerdown', (e) => { const p = kpos(e); hold = flags.findIndex((f) => Math.abs(f.x - p.x) * kcv.clientWidth < 22 && Math.abs(f.y - p.y - 0.06) * kcv.clientHeight < 30); if (hold >= 0) { run = false; iter = 0; kcv.setPointerCapture(e.pointerId); } else if (sheep.length < 160) { sheep.push(mk(p.x, p.y)); blip(rand(260, 340), 0.12); if (iter) { run = true; runT = 0.4; } } });
  kcv.addEventListener('pointermove', (e) => { if (hold >= 0) { const p = kpos(e); flags[hold] = { x: clamp(p.x, 0.02, 0.98), y: clamp(p.y, 0.15, 0.98) }; } });
  const kup = () => { hold = -1; }; kcv.addEventListener('pointerup', kup); kcv.addEventListener('pointercancel', kup);
  loop(kcv, (dt, t) => {
    const { c, w, h } = fit(kcv);
    if (run && (runT -= dt) <= 0) {
      runT = reduced ? 0.1 : 0.55; iter++; let mv = 0; const lab = sheep.map(near); flags = flags.map((f, i) => { const m = sheep.filter((_, j) => lab[j] === i); if (!m.length) return f; const n = { x: m.reduce((a, s) => a + s.x, 0) / m.length, y: m.reduce((a, s) => a + s.y, 0) / m.length }; mv += Math.sqrt(d2(n, f)); return n; }); if (mv < 0.0005 || iter > 40) { run = false; iter = -iter; tickOff('sheep'); }
    }
    const spread = sheep.reduce((a, s) => a + Math.sqrt(d2(s, flags[near(s)])), 0) / sheep.length; const msg = run ? `k = ${k} · round ${iter}` : iter < 0 ? `k = ${k} · settled in ${-iter} rounds ✿` : `k = ${k} · average walk ${(spread * 100).toFixed(0)} m`; if (kst.textContent !== msg) kst.textContent = msg;
    c.clearRect(0, 0, w, h); const q = 14; for (let x = 0; x < w; x += q) for (let y = 0; y < h; y += q) { c.fillStyle = WOOL[near({ x: (x + 7) / w, y: (y + 7) / h })]; c.globalAlpha = ((x + y) / q) % 2 ? 0.26 : 0.34; c.fillRect(x, y, q, q); } c.globalAlpha = 1;
    sheep.slice().sort((a, b) => a.y - b.y).forEach((s) => {
      const l = near(s); if (l !== s.l) { s.l = l; s.hop = 1; } s.hop = Math.max(0, s.hop - dt * 3); const x = s.x * w + Math.sin(t * 0.8 + s.p) * 3; const y = s.y * h - Math.sin(s.hop * Math.PI) * 13; const dir = Math.cos(t * 0.8 + s.p) > 0 ? 1 : -1;
      line(c, [[x - 4, y + 4], [x - 4, y + 10]], C.ink, 2); line(c, [[x + 4, y + 4], [x + 4, y + 10]], C.ink, 2); [[-5, 0], [0, -4], [5, 0], [0, 3]].forEach(([a, b]) => dot(c, x + a, y + b, 6, C.brown)); [[-5, 0], [0, -4], [5, 0], [0, 3]].forEach(([a, b]) => dot(c, x + a, y + b, 5, WOOL[l])); dot(c, x + dir * 10, y - 2, 4, C.ink); dot(c, x + dir * 11, y - 3, 1, '#fff');
    });
    flags.forEach((f, i) => { const x = f.x * w; const y = f.y * h; line(c, [[x, y], [x, y - 38]], C.brown, 4); c.fillStyle = WOOL[i]; c.strokeStyle = C.brown; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - 38); c.lineTo(x + 26, y - 29 + Math.sin(t * 5 + i) * 2); c.lineTo(x, y - 19); c.closePath(); c.fill(); c.stroke(); });
  });

  /* ================= MAIL ================= */
  const MAD = { who: ['recruiter', 'fellow WashU student', 'professor', 'bookworm', 'violist (sorry)', 'very lost tourist'], feel: ['urgently', 'casually', 'politely', 'desperately', 'finally'], what: ['an internship', 'a project', 'research', 'your bookshelf', 'chamber music', 'Moby-Dick'], ps: ['your k-means sheep are adorable.', 'I beat your platformer.', 'have you read this one?', 'my road has no center line.', 'the violin lesson went badly.'] };
  const slots = $$('[data-mad]').filter((b) => MAD[b.dataset.mad]); const turnTo = (b, i) => { b.dataset.i = i; b.textContent = MAD[b.dataset.mad][i]; };
  slots.forEach((b) => { turnTo(b, 0); b.addEventListener('click', () => { turnTo(b, (+b.dataset.i + 1) % MAD[b.dataset.mad].length); blip(620, 0.04); }); });
  $('[data-mad="spin"]').addEventListener('click', () => { slots.forEach((b) => turnTo(b, Math.floor(rand(0, MAD[b.dataset.mad].length)))); blip(520); });
  const form = $('[data-compose]');
  $('[data-mad="use"]').addEventListener('click', () => { const v = Object.fromEntries(slots.map((b) => [b.dataset.mad, b.textContent])); form.body.value = `Hi April! I'm a ${v.who} and I ${v.feel} want to talk about ${v.what}. Also, ${v.ps}\n\n`; if (!form.subject.value) form.subject.value = `about ${v.what}`; form.body.focus(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const go = () => { window.location.href = `mailto:aprilz@wustl.edu?subject=${encodeURIComponent(form.subject.value || 'hi April!')}&body=${encodeURIComponent(form.body.value || '')}`; };
    if (reduced) { go(); return; }
    const r = form.getBoundingClientRect(); const p = el(`<div class="plane" aria-hidden="true"><svg viewBox="0 0 120 80"><path d="M4 40L116 6 70 74 52 50z" fill="${C.cream}" ${S}/><path d="M116 6L52 50v24l14-16" fill="${C.mint}" ${S}/></svg></div>`); p.style.left = `${r.left + r.width / 2 - 60}px`; p.style.top = `${r.top + r.height / 2 - 40}px`;
    form.classList.add('folding'); blip(700, 0.08); setTimeout(() => document.body.append(p), 380); setTimeout(() => { form.classList.remove('folding'); p.remove(); }, 2300); setTimeout(go, 1500);
  });

  /* ================= STICKER BOOTH ================= */
  const stuck = $('.stuck'); const tray = $('.stickers'); let chosen = '🌸';
  ['🌸', '⭐', '🎀', '🦋', '💿', '🎻'].forEach((s) => { const b = el(`<button type="button" aria-label="${s} sticker" aria-pressed="${s === chosen}">${s}</button>`); b.addEventListener('click', () => { chosen = s; $$('button[aria-pressed]', tray).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }); tray.append(b); });
  const wipe = el('<button type="button" aria-label="Peel off all stickers">✕</button>'); wipe.addEventListener('click', () => stuck.replaceChildren()); tray.append(wipe);
  stuck.addEventListener('click', (e) => { if (stuck.children.length > 40) stuck.firstChild.remove(); const s = el(`<span>${chosen}</span>`); s.style.left = `${e.offsetX / stuck.clientWidth * 100}%`; s.style.top = `${e.offsetY / stuck.clientHeight * 100}%`; s.style.setProperty('--r', `${rand(-25, 25)}deg`); stuck.append(s); blip(rand(700, 1000), 0.05); });

  /* ================= STACK (pancakes) ================= */
  // the top pancake seen from slightly above, with butter and syrup running down two sides
  const TOP = `<svg class="topper" viewBox="0 0 340 128" aria-hidden="true"><ellipse cx="170" cy="36" rx="166" ry="31" fill="#E2A557" ${S}/><ellipse cx="170" cy="34" rx="148" ry="24" fill="#CF8A3F"/><path d="M62 32c14-19 74-20 112-19 46 0 100 5 108 20 5 9 1 15-3 21v36c0 12-17 12-17 0V68c0-7-10-8-11 0v12c0 10-15 10-15 0V64c-40 5-90 5-132 0v38c0 12-18 12-18 0V74c0-8-11-8-12-1v7c-1 9-14 8-14-1V52c-3-7-3-13 2-20z" fill="#8A4B22"/><path d="M84 30c14-8 40-10 62-10" fill="none" stroke="#B8763F" stroke-width="5" stroke-linecap="round"/><path d="M146 20l42-5 14 12-42 7z" fill="#FFF6C9" ${S}/><path d="M146 20v11l14 13V34zM160 34l42-7v10l-42 7z" fill="#F4D978" ${S}/></svg>`;
  const cakes = $('.cakes'); const layers = $$('.layer');
  const serve = (l) => { layers.forEach((x) => x.classList.toggle('served', x === l)); $$('button', cakes).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === l.dataset.layer))); };
  layers.forEach((l, i) => {
    const b = el(`<button type="button" class="cake" data-l="${l.dataset.layer}" style="--i:${i};--w:${[93, 96, 94, 97, 95][i]}%;--x:${[0, 3, -3, 2, -1][i]}px">${i ? '' : TOP}<span>${$('h3', l).textContent}</span></button>`);
    b.addEventListener('click', () => { serve(l); tickOff('flip'); b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip'); blip(300 + i * 70, 0.1); });
    cakes.append(b);
  });
  serve(layers[0]);
  $('.pan').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('[data-pan]').textContent = `${b.textContent}: ${b.dataset.why}`; b.classList.remove('sizzle'); void b.offsetWidth; b.classList.add('sizzle'); blip(1200, 0.03, 0.02); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-boot]'); if (b) boot(b.dataset.boot); });

  /* ================= LANDING PAGE RECORDING (scroll scrubs the video) ================= */
  const reel = $('.reel-scroll'); const vid = $('video', reel); const drive = $('[data-reel]'); let driving = false; let cur = 0; let asked = false;
  const CAPS = [[0, '1. It opens as a blueprint: lanes, curbs and crosswalks drawn to size.'], [0.18, '2. Scroll, and the real street spreads out from the middle of the drawing.'], [0.5, '3. The camera drops from the planner\'s view down to street level.'], [0.7, '4. The light turns green, and you drive through what you just built.'], [0.9, '5. The headline lands, and the rest of the site would start here.']];
  const cap = $('.reel-cap'); let capN = -1;
  const loadReel = async () => { // whole file first, so every frame can be seeked to
    if (asked) return; asked = true;
    try { const r = await fetch('assets/streets.mp4'); if (!r.ok) throw new Error(r.status); vid.src = URL.createObjectURL(await r.blob()); } catch (err) { vid.src = 'assets/streets.mp4'; }
    vid.preload = 'auto'; vid.load();
  };
  $('#streets').addEventListener('win:open', loadReel);
  const drv = (on) => { driving = on; drive.textContent = on ? 'pause ❚❚' : 'drive it for me ▶'; };
  drive.addEventListener('click', () => { if (!driving && reel.scrollTop + reel.clientHeight > reel.scrollHeight - 4) reel.scrollTop = 0; pos = reel.scrollTop; drv(!driving); });
  let pos = 0; ['wheel', 'pointerdown', 'keydown'].forEach((n) => reel.addEventListener(n, () => drv(false), { passive: true }));
  loop(reel, (dt) => {
    const max = reel.scrollHeight - reel.clientHeight;
    if (driving) { pos = Math.min(max, pos + max * dt / 13); reel.scrollTop = pos; if (pos >= max) drv(false); }
    const g = max ? reel.scrollTop / max : 0; cur += (g - cur) * Math.min(1, dt * 9); $('.reel-bar i').style.width = `${g * 100}%`; $('.reel-hint').style.opacity = g > 0.02 ? 0 : 1;
    const n = CAPS.filter((q) => cur >= q[0]).length - 1; if (n !== capN) { capN = n; cap.textContent = CAPS[Math.max(0, n)][1]; }
    if (g > 0.97) tickOff('street');
    if (vid.readyState >= 1 && !vid.seeking) { const t = cur * (vid.duration - 0.05); if (Math.abs(t - vid.currentTime) > 0.02) vid.currentTime = t; }
  });

  /* ================= X-RAY: what is really running in each window ================= */
  const TECH = {
    welcome: () => `plain HTML, CSS and JavaScript · no frameworks, no build step · ${stuck.children.length} stickers placed`,
    reading: () => 'CSS marquee + keyframes',
    projects: () => ({ rag: 'toy rule checker · the real one retrieves from ChromaDB and asks Gemini', devfest: 'random search under a budget constraint', capacity: 'greedy nearest-neighbor planner, replans on every click', florasense: 'canvas resampling, sharper by the second', mnist: 'k-means++ · 40 centroids × 196 px · trained on 8,000 MNIST digits · 78.6% on 2,000 it never saw', spooling: 'angular velocity, low-pass filtered into tension', optics: 'thin-lens ray transfer matrices · 14 rays traced per frame' }[loaded]),
    stack: () => 'DOM + CSS transforms',
    streets: () => `original: Three.js + custom GLSL shaders · here: H.264, frame ${Math.round((vid.currentTime || 0) * 24)}, scrubbed by scroll position`,
    about: () => { const t = $('[role="tab"][aria-selected="true"]').id; return $('.tabpanel:not([hidden])', about).classList.contains('plain') ? 'just HTML' : { 't-me': `canvas compositing (destination-out) · skate speed ${Math.hypot(vx, vy).toFixed(0)} px/s`, 't-exp': `2D platformer physics · x ${me.x.toFixed(0)} · vy ${me.vy.toFixed(0)}`, 't-lead': 'sampling without replacement', 't-skills': `rigid-body circles · impulse collisions · ${pins.length * (pins.length - 1) / 2} pairs × 4 solver passes per frame` }[t]; },
    books: () => 'inline SVG, staggered CSS transforms',
    violin: () => (bow ? `sawtooth ${(STR[bow.s][1] * 2 ** (bow.n / 12)).toFixed(1)} Hz + 5.6 Hz vibrato, two filters` : 'Web Audio · bowed: filtered sawtooth · plucked: Karplus-Strong'),
    kmeans: () => `k-means++ seeding, then Lloyd's algorithm · ${sheep.length} sheep × ${k} flags`,
    contact: () => 'mailto link · nothing you type is stored',
  };
  let xray = false; let fps = 60; let shown = 0;
  const strips = $$('.win').map((w) => { const p = el('<p class="tech" hidden></p>'); w.append(p); return [w, p]; });
  $$('[data-xray]').forEach((b) => b.addEventListener('click', () => { xray = !xray; shown = 0; document.body.classList.toggle('xray', xray); $$('[data-xray]').forEach((x) => x.setAttribute('aria-pressed', String(xray))); strips.forEach(([, p]) => { p.hidden = !xray; }); }));
  loop(document.body, (dt, t) => { if (dt) fps += (1 / dt - fps) * 0.05; if (!xray || t - shown < 0.25) return; shown = t; strips.forEach(([w, p]) => { if (!w.hidden) p.textContent = `${TECH[w.id]()} · ${Math.round(fps)} fps`; }); });
})();
