// Arman Portfolio — minimal JS for the static build.
// Animations come later, section by section (data-section / data-animate hooks).

// Hero hover: glass-break cracks follow the cursor, click shatters.
// Jagged branching cracks with shard glints, fading slowly.
// Desktop pointer only, respects reduced-motion.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero__silver-lines');
  if (!hero || !canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ctx = canvas.getContext('2d');
  let cracks = [];
  let last = null;
  let running = false;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width;
    canvas.height = r.height;
  };
  resize();
  window.addEventListener('resize', resize);

  // One jagged crack from (x,y) heading at angle, with branches
  const spawnCrack = (x, y, angle, length, life) => {
    const points = [{ x, y }];
    let cx = x, cy = y, a = angle;
    const steps = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < steps; i++) {
      a += (Math.random() - 0.5) * 0.9;
      const seg = (length / steps) * (0.6 + Math.random() * 0.8);
      cx += Math.cos(a) * seg;
      cy += Math.sin(a) * seg;
      points.push({ x: cx, y: cy });
      // branch crack
      if (Math.random() < 0.45 && length > 40) {
        spawnCrack(cx, cy, a + (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.7), length * 0.45, life * 0.85);
      }
    }
    cracks.push({ points, life, width: length > 90 ? 1.4 : 0.9 });
    if (cracks.length > 260) cracks.splice(0, cracks.length - 260);
  };

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    cracks = cracks.filter((c) => c.life > 0);
    for (const c of cracks) {
      c.life -= 0.004;
      const a = Math.max(c.life, 0);
      // dark edge under bright edge = cracked glass depth
      for (const [style, offset] of [[`rgba(0,0,0,${0.55 * a})`, 1], [`rgba(240,246,248,${0.9 * a})`, 0]]) {
        ctx.strokeStyle = style;
        ctx.lineWidth = c.width;
        ctx.shadowColor = `rgba(234,238,233,${0.45 * a})`;
        ctx.shadowBlur = offset ? 0 : 5;
        ctx.beginPath();
        c.points.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x + offset, p.y + offset);
          else ctx.lineTo(p.x + offset, p.y + offset);
        });
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 0;
    if (cracks.length) requestAnimationFrame(draw);
    else running = false;
  };

  const start = () => {
    if (!running) { running = true; requestAnimationFrame(draw); }
  };

  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (y > r.height) { last = null; return; }
    if (last && Math.hypot(x - last.x, y - last.y) > 26) {
      const angle = Math.atan2(y - last.y, x - last.x);
      // cracks spread sideways from the cursor path, like glass stressing
      spawnCrack(x, y, angle + (Math.random() - 0.5) * 1.6, 70 + Math.random() * 90, 1);
      if (Math.random() < 0.6) spawnCrack(x, y, angle + Math.PI + (Math.random() - 0.5) * 1.6, 50 + Math.random() * 70, 0.9);
      last = { x, y };
      start();
    } else if (!last) {
      last = { x, y };
    }
  });

  // Click = shatter burst in all directions
  hero.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (y > r.height) return;
    const count = 9 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      spawnCrack(x, y, (i / count) * Math.PI * 2 + Math.random() * 0.5, 130 + Math.random() * 170, 1.15);
    }
    start();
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

// About spider: follows the cursor inside the About section with lag,
// tilting toward its movement, then drifts back home when cursor leaves.
(() => {
  const about = document.querySelector('.about');
  const spider = document.querySelector('.about__spider');
  if (!about || !spider) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, rot = 0, raf = null;

  const tick = () => {
    const px = x, py = y;
    x += (tx - x) * 0.045;
    y += (ty - y) * 0.045;
    const vx = x - px;
    rot += ((Math.max(-18, Math.min(18, vx * 2.2))) - rot) * 0.08;
    spider.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
    if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1 || Math.abs(rot) > 0.05) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = null;
    }
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(tick); };

  about.addEventListener('pointermove', (e) => {
    const s = spider.getBoundingClientRect();
    const cx = s.left + s.width / 2 - x;
    const cy = s.top + s.height / 2 - y;
    // follow at a distance, capped so it stays in its area
    tx = Math.max(-260, Math.min(420, (e.clientX - cx) * 0.55));
    ty = Math.max(-60, Math.min(520, (e.clientY - cy) * 0.55));
    start();
  });
  about.addEventListener('pointerleave', () => { tx = 0; ty = 0; start(); });
})();
