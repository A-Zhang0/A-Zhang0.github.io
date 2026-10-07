document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
      const expanded = links.classList.contains('open');
      toggle.setAttribute('aria-expanded', expanded);
    });
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const header = document.getElementById('parallaxHeader');
  const headerLayers = header ? Array.from(header.querySelectorAll('.ph-layer')) : [];
  const driftEls = Array.from(document.querySelectorAll('.parallax-img'));

  let ticking = false;

  function update() {
    if (header && headerLayers.length > 1) {
      const h = header.offsetHeight;
      const progress = Math.min(1, window.scrollY / (h * 0.9));
      const segment = progress * (headerLayers.length - 1);
      const idx = Math.floor(segment);
      headerLayers.forEach((layer, i) => {
        if (i === idx) layer.style.opacity = String(1 - (segment - idx));
        else if (i === idx + 1) layer.style.opacity = String(segment - idx);
        else layer.style.opacity = '0';
      });
    }

    const vh = window.innerHeight;
    [...headerLayers, ...driftEls].forEach(el => {
      const parent = el.closest('.parallax-header, .photo-banner') || el;
      const rect = parent.getBoundingClientRect();
      const center = (rect.top + rect.height / 2 - vh / 2) / vh;
      const shift = Math.max(-1, Math.min(1, center)) * 24;
      el.style.transform = `translateY(${shift}px)`;
    });

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
});
