// Arman Portfolio — minimal JS for the static build.
// Animations come later, section by section (data-section / data-animate hooks).

// Smooth scroll (Lenis), respecting reduced-motion
if (window.Lenis && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  // Anchor links glide through Lenis instead of jumping
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) { e.preventDefault(); lenis.scrollTo(target); }
    });
  });
}

// Hero hover: silver lines follow the cursor and fade out, like chrome
// scratches catching light. Desktop pointer only, respects reduced-motion.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero__silver-lines');
  if (!hero || !canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ctx = canvas.getContext('2d');
  let lines = [];
  let last = null;
  let running = false;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width;
    canvas.height = r.height;
  };
  resize();
  window.addEventListener('resize', resize);

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    lines = lines.filter((l) => l.life > 0);
    for (const l of lines) {
      l.life -= 0.016;
      const a = Math.max(l.life, 0);
      const grad = ctx.createLinearGradient(l.x1, l.y1, l.x2, l.y2);
      grad.addColorStop(0, `rgba(234,238,233,0)`);
      grad.addColorStop(0.5, `rgba(234,238,233,${0.75 * a})`);
      grad.addColorStop(1, `rgba(160,170,180,0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = l.width;
      ctx.shadowColor = `rgba(234,238,233,${0.6 * a})`;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    if (lines.length) requestAnimationFrame(draw);
    else running = false;
  };

  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (y > r.height) { last = null; return; }
    if (last) {
      const dx = x - last.x;
      const dy = y - last.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        // main streak along movement + two offset silver companions
        for (const off of [-14, 0, 14]) {
          const nx = dist ? -dy / dist : 0;
          const ny = dist ? dx / dist : 0;
          lines.push({
            x1: last.x + nx * off - dx * 1.6,
            y1: last.y + ny * off - dy * 1.6,
            x2: x + nx * off + dx * 1.6,
            y2: y + ny * off + dy * 1.6,
            width: off === 0 ? 1.6 : 0.8,
            life: off === 0 ? 1 : 0.7,
          });
        }
        if (lines.length > 220) lines.splice(0, lines.length - 220);
        last = { x, y };
        if (!running) { running = true; requestAnimationFrame(draw); }
      }
    } else {
      last = { x, y };
    }
  });
  hero.addEventListener('pointerleave', () => { last = null; });
})();

// Mobile nav toggle
const navToggle = document.querySelector('.nav-toggle');
const primaryNav = document.querySelector('.primary-nav');
if (navToggle && primaryNav) {
  navToggle.addEventListener('click', () => {
    const open = primaryNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  primaryNav.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      primaryNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

// Contact form chips (single-select per group, as in the design)
document.querySelectorAll('[data-chip-group]').forEach((group) => {
  group.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    group.querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('is-selected', c === chip);
      c.setAttribute('aria-pressed', String(c === chip));
    });
  });
});

// Contact form: no backend yet — prevent submit and say so honestly.
const form = document.querySelector('.contact-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = form.querySelector('.contact-form__note');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    note.hidden = false;
    note.textContent = 'Thanks — the form is not wired up yet. Please email hello@armandesigns.com for now.';
  });
}

// Footer year
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = new Date().getFullYear();
});
