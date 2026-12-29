/* april.os: window manager, taskbar, reading widget, profile tabs. The toys inside windows live in toys.js. Plain JS, no dependencies. */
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
    if (!isPhone()) w.style.maxHeight = `${dh - y - 10}px`; // keep the bottom edge above the taskbar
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
    if (w.classList.contains('widget') && isPhone() && wasHidden) w.scrollIntoView({ block: 'center' });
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
