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

// Hero background videos: force muted autoplay (some browsers ignore the
// muted attribute alone), retry on first interaction if blocked.
document.querySelectorAll('.hero video').forEach((video) => {
  video.muted = true;
  video.defaultMuted = true;
  const play = () => video.play().catch(() => {});
  if (video.readyState >= 2) play();
  video.addEventListener('canplay', play, { once: true });
  document.addEventListener('pointerdown', play, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && video.paused) play();
  });
});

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
