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
    document.body.classList.toggle('menu-open', open);
  });
  primaryNav.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      primaryNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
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


// About spider: walks with scroll from its home position down to the web
// at the bottom-left, with a stepping bob/tilt while moving. Scrolling
// back up walks it home. Reduced-motion keeps it still.
(() => {
  const about = document.querySelector('.about');
  const spider = document.querySelector('.about__spider');
  if (!about || !spider) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Path in px relative to spider home: home -> left web -> behind
  // process cards -> right-bottom shell. Behind cards/text via z-index.
  const WAYPOINTS = [
    { x: 0, y: 0 },
    { x: -430, y: 430 },
    { x: -735, y: 930 },   // left web
    { x: -380, y: 1230 },
    { x: 180, y: 1420 },   // behind process cards
    { x: 640, y: 1620 },   // right-bottom shell
    { x: 1520, y: 1720 },  // walks completely outside right edge
  ];
  let target = 0;   // scroll progress 0..1
  let current = 0;  // smoothed progress
  let raf = null;
  let stepPhase = 0;
  let faceAngle = 0;

  const bezier = (t) => {
    const seg = Math.min(WAYPOINTS.length - 2, Math.floor(t * (WAYPOINTS.length - 1)));
    const local = t * (WAYPOINTS.length - 1) - seg;
    const smooth = local * local * (3 - 2 * local);
    const a = WAYPOINTS[seg], b = WAYPOINTS[seg + 1];
    return { x: a.x + (b.x - a.x) * smooth, y: a.y + (b.y - a.y) * smooth };
  };

  const tick = () => {
    const prev = current;
    current += (target - current) * 0.22;
    if (Math.abs(target - current) < 0.0004) current = target;
    const speed = Math.abs(current - prev);
    stepPhase += speed * 105; // steps advance only while actually walking
    const scale = spider.offsetWidth / 390; // path designed at desktop size
    const pos0 = bezier(current);
    const pos = { x: pos0.x * scale, y: pos0.y * scale };
    const ahead = bezier(Math.min(1, current + 0.01));
    const heading = Math.atan2(ahead.y - pos.y, ahead.x - pos.x) * 180 / Math.PI;
    const walking = speed > 0.00012;
    const bob = walking ? Math.abs(Math.sin(stepPhase)) * -4 : 0;
    const sway = walking ? Math.sin(stepPhase) * 2.5 : 0;
    const legWiggle = 1;
    // Tetrapod gait: alternate leg groups swing while walking
    spider.querySelectorAll('.spider-leg').forEach((leg) => {
      const phase = parseFloat(leg.dataset.phase || 0);
      const swing = walking ? Math.sin(stepPhase + phase) * 10 : 0;
      const lift = walking ? Math.max(0, Math.sin(stepPhase + phase + 1.2)) * 0.03 : 0;
      leg.style.transform = `rotate(${swing}deg) scale(${1 + lift})`;
    });
    // Face travel direction fully (spider art faces down), both ways
    const dir = target >= current ? 1 : -1;
    let want = heading - 90 + (dir < 0 ? 180 : 0);
    want = ((want + 540) % 360) - 180;
    let diff = ((want - faceAngle + 540) % 360) - 180;
    faceAngle += diff * 0.12;
    const face = faceAngle;
    spider.style.transform =
      `translate(${pos.x}px, ${pos.y + bob}px) rotate(${face + sway}deg) scale(1, ${legWiggle})`;
    if (current !== target || walking) raf = requestAnimationFrame(tick);
    else raf = null;
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const onScroll = () => {
    const r = about.getBoundingClientRect();
    const vh = window.innerHeight;
    // Existing path keeps its timing; after it completes, extra scroll
    // drives the final exit segment fully outside the right edge.
    const base = Math.max(0, Math.min(1, (vh * 0.5 - r.top) / (r.height * 1.5)));
    const extra = Math.max(0, (-r.top) - (r.height * 1.5 - vh * 0.5));
    const exit = Math.max(0, Math.min(1, extra / 210));
    target = (base * 5 + exit) / 6;
    start();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();


// Quote spider: reappears from the right edge as the quote section
// enters, walks across to the web at the left-bottom. Reverse scroll
// walks it back out to the right. Reduced-motion keeps it on the web.
(() => {
  const quote = document.querySelector('.quote');
  const spider = document.querySelector('.quote__spider');
  if (!quote || !spider) return;
  const WAYPOINTS = [
    { x: 2650, y: 180 },   // completely outside right edge
    { x: 2050, y: 300 },   // reappears from right
    { x: 1250, y: 430 },
    { x: 560, y: 470 },
    { x: -110, y: 400 },   // left-bottom web, clear of quote text
  ];
  const bezier = (t) => {
    const seg = Math.min(WAYPOINTS.length - 2, Math.floor(t * (WAYPOINTS.length - 1)));
    const local = t * (WAYPOINTS.length - 1) - seg;
    const smooth = local * local * (3 - 2 * local);
    const a = WAYPOINTS[seg], b = WAYPOINTS[seg + 1];
    return { x: a.x + (b.x - a.x) * smooth, y: a.y + (b.y - a.y) * smooth };
  };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const scale = spider.offsetWidth / 390;
    const end = WAYPOINTS[WAYPOINTS.length - 1];
    spider.style.transform = `translate(${end.x * scale}px, ${end.y * scale}px) rotate(90deg)`;
    return;
  }
  let target = 0, current = 0, raf = null, stepPhase = 0, faceAngle = 90;
  const tick = () => {
    const prev = current;
    current += (target - current) * 0.22;
    if (Math.abs(target - current) < 0.0004) current = target;
    const speed = Math.abs(current - prev);
    stepPhase += speed * 105;
    const scale = spider.offsetWidth / 390;
    const pos0 = bezier(current);
    const pos = { x: pos0.x * scale, y: pos0.y * scale };
    const ahead = bezier(Math.min(1, current + 0.01));
    const heading = Math.atan2(ahead.y - pos0.y, ahead.x - pos0.x) * 180 / Math.PI;
    const walking = speed > 0.00012;
    const bob = walking ? Math.abs(Math.sin(stepPhase)) * -4 : 0;
    const sway = walking ? Math.sin(stepPhase) * 2.5 : 0;
    spider.querySelectorAll('.spider-leg').forEach((leg) => {
      const phase = parseFloat(leg.dataset.phase || 0);
      const swing = walking ? Math.sin(stepPhase + phase) * 10 : 0;
      const lift = walking ? Math.max(0, Math.sin(stepPhase + phase + 1.2)) * 0.03 : 0;
      leg.style.transform = `rotate(${swing}deg) scale(${1 + lift})`;
    });
    const dir = target >= current ? 1 : -1;
    let want = heading - 90 + (dir < 0 ? 180 : 0);
    want = ((want + 540) % 360) - 180;
    let diff = ((want - faceAngle + 540) % 360) - 180;
    faceAngle += diff * 0.12;
    spider.style.transform =
      `translate(${pos.x}px, ${pos.y + bob}px) rotate(${faceAngle + sway}deg)`;
    if (current !== target || walking) raf = requestAnimationFrame(tick);
    else raf = null;
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const onScroll = () => {
    const r = quote.getBoundingClientRect();
    const vh = window.innerHeight;
    target = Math.max(0, Math.min(1, (vh * 0.92 - r.top) / (vh * 0.95)));
    start();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();

// Process cards: cursor spotlight follows mouse inside each card
document.querySelectorAll('.process-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
    card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
  });
});

// Selected Works: left-to-right draggable curtain reveal per card
document.querySelectorAll('.work-card:not(.work-card--center) .work-card__img').forEach((box) => {
  const img = box.querySelector('img');
  if (!img) return;
  const base = document.createElement('div');
  base.className = 'work-card__base';
  base.innerHTML = '<strong>Cool Towel</strong><span>Product design case study. Drag to reveal project details.</span><span>UI/UX - Research - Prototype</span>';
  const curtain = document.createElement('div');
  curtain.className = 'work-card__curtain';
  box.insertBefore(base, img);
  curtain.appendChild(img);
  box.appendChild(curtain);
  const handle = document.createElement('div');
  handle.className = 'work-card__handle';
  handle.setAttribute('role', 'slider');
  handle.setAttribute('aria-label', 'Drag to reveal project details');
  box.appendChild(handle);

  let dragging = false;
  const setPos = (clientX) => {
    const r = box.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, (clientX - r.left) / r.width * 100));
    box.style.setProperty('--pos', pct + '%');
  };
  box.addEventListener('pointerdown', (e) => {
    dragging = true;
    box.setPointerCapture(e.pointerId);
    setPos(e.clientX);
    e.preventDefault();
  });
  box.addEventListener('pointermove', (e) => { if (dragging) setPos(e.clientX); });
  const stop = () => { dragging = false; };
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
});

// Remaining sections: scroll reveal for titles, services, quote, contact, footer
(() => {
  const targets = document.querySelectorAll(
    '.expertise__title,.expertise__intro,.service,.quote blockquote,.contact__title,.contact-form,.site-footer'
  );
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  targets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = (i % 4) * 0.08 + 's';
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.18 });
  targets.forEach((el) => io.observe(el));
})();

// Selected Works v2: one curtain over the whole strip, yellow dot drags
// it with a wave edge; clicking a card opens a popup.
(() => {
  const strip = document.querySelector('.works__strip');
  const dot = document.querySelector('.works__dot');
  if (!strip || !dot) return;
  const curtain = document.createElement('div');
  curtain.className = 'works__curtain';
  strip.appendChild(curtain);
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','works__lightning');
  svg.setAttribute('viewBox','0 0 1000 600');
  svg.setAttribute('preserveAspectRatio','none');
  svg.innerHTML = '<polyline class="bolt-glow"/><polyline class="bolt-core"/>';
  strip.appendChild(svg);
  const boltGlow = svg.querySelector('.bolt-glow');
  const boltCore = svg.querySelector('.bolt-core');
  let pos = 50, target = 50, phase = 0, raf = null, dragging = false;

  const render = () => {
    pos += (target - pos) * 0.14;
    phase += 0.08 + Math.abs(target - pos) * 0.01;
    const pts = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const y = i / steps * 100;
      const wave = Math.sin(phase + i * 0.85) * (1.2 + Math.abs(target - pos) * 0.12);
      pts.push(`${Math.max(0, Math.min(100, pos + wave))}% ${y}%`);
    }
    const bandPts = [];
    for (let i = 0; i <= steps; i++) {
      const y = i / steps * 100;
      const wave = Math.sin(phase + i * 0.85) * (1.2 + Math.abs(target - pos) * 0.12);
      bandPts.push(`${Math.max(0, Math.min(100, pos - 11 + wave + (50 - y) * 0.06))}% ${y}%`);
    }
    const bandRight = [];
    for (let i = steps; i >= 0; i--) {
      const y = i / steps * 100;
      const wave = Math.sin(phase + i * 0.85) * (1.2 + Math.abs(target - pos) * 0.12);
      bandRight.push(`${Math.max(0, Math.min(100, pos + 11 + wave + (50 - y) * 0.06))}% ${y}%`);
    }
    curtain.style.clipPath = `polygon(${bandPts.join(',')},${bandRight.join(',')})`;
    const boltPts = [];
    for (let i = 0; i <= steps; i++) {
      const y = i / steps * 600;
      const jag = (Math.sin(phase * 2.7 + i * 2.39) + Math.sin(phase * 5.1 + i * 5.7) * 0.6) * (6 + Math.abs(target - pos) * 0.55);
      boltPts.push(`${(pos / 100 * 1000 + jag).toFixed(1)},${y.toFixed(1)}`);
    }
    boltGlow.setAttribute('points', boltPts.join(' '));
    boltCore.setAttribute('points', boltPts.join(' '));
    dot.style.transform = `translateX(${(pos - 50) / 100 * strip.clientWidth}px)`;
    // Wave travels through the cards themselves
    strip.querySelectorAll('.work-card').forEach((card, i, all) => {
      const cardPos = (i + 0.5) / all.length * 100;
      const dist = Math.abs(cardPos - pos);
      const lift = Math.max(0, 1 - dist / 26);
      const y = -lift * 26 + Math.sin(phase * 1.6 + i * 0.9) * lift * 5;
      const rot = (cardPos - pos) * 0.14 * lift;
      const rotY = Math.sin((cardPos - pos) * 0.11) * 22 * Math.max(lift, 0.25);
      const scale = 0.94 + lift * 0.16;
      const squeeze = 0.86 + lift * 0.22;
      const bright = 0.8 + lift * 0.43;
      card.style.transform = `translateZ(${(-15 + lift * 165).toFixed(0)}px) translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)}) scaleX(${squeeze.toFixed(3)})`;
      card.style.filter = `brightness(${bright.toFixed(2)})`;
      card.style.zIndex = lift > 0.35 ? 4 : 1;
      const imgBox = card.querySelector('.work-card__img');
      if (imgBox) imgBox.style.clipPath = 'none';
    });
    if (Math.abs(target - pos) > 0.05 || dragging) raf = requestAnimationFrame(render);
    else raf = null;
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(render); };
  const setFromX = (clientX) => {
    const r = strip.getBoundingClientRect();
    target = Math.max(2, Math.min(98, (clientX - r.left) / r.width * 100));
    start();
  };
  dot.addEventListener('pointerdown', (e) => {
    dragging = true; dot.setPointerCapture(e.pointerId); setFromX(e.clientX); e.preventDefault();
  });
  dot.addEventListener('pointermove', (e) => { if (dragging) setFromX(e.clientX); });
  const stop = () => { dragging = false; start(); };
  dot.addEventListener('pointerup', stop);
  dot.addEventListener('pointercancel', stop);
  start();

  // Card click popup
  const popup = document.createElement('div');
  popup.className = 'work-popup'; popup.hidden = true;
  popup.innerHTML = '<div class="work-popup__box"><button class="work-popup__close" aria-label="Close">×</button><p>01 / Project</p><h3>Cool Towel</h3><p>Product design case study. Research, structure and interface design for a real product problem.</p><p><strong>UI/UX · Research · Prototype</strong></p></div>';
  document.body.appendChild(popup);
  popup.querySelector('.work-popup__close').addEventListener('click', () => { popup.hidden = true; });
  popup.addEventListener('click', (e) => { if (e.target === popup) popup.hidden = true; });
  document.querySelectorAll('.work-card:not(.work-card--center)').forEach((card) => {
    card.addEventListener('click', () => { popup.hidden = false; });
  });
})();

/* Quote word-by-word reveal on scroll */
(() => {
  const el = document.querySelector('.quote .display');
  if (!el) return;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (/^\s+$/.test(part) || !part) frag.appendChild(document.createTextNode(part));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  const words = [...el.querySelectorAll('.w')];
  const update = () => {
    const r = el.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
    const count = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < count));
  };
  addEventListener('scroll', update, { passive: true });
  update();
})();

/* Get In Touch marquee */
(() => {
  const t = document.querySelector('.contact__title');
  if (!t) return;
  const track = document.createElement('span');
  track.className = 'contact__track';
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('span');
    s.textContent = 'Get In Touch';
    track.appendChild(s);
  }
  t.textContent = '';
  t.appendChild(track);
})();

/* Footer grab physics like Hunain skills: grab, drag, throw, gravity, floor, collisions */
(() => {
  const box = document.querySelector('.footer__stickers');
  if (!box) return;
  const items = [...box.querySelectorAll('.badge,.sticker')].map((el) => ({ el, x:0,y:0,vx:0,vy:0,rot:0,vr:0,held:false }));
  let drag = null, lastX=0,lastY=0,lastT=0, running=false;
  const tick = () => {
    let active=false;
    const floorY = innerWidth <= 1100 ? 0 : 90;
    items.forEach((it)=>{
      if(!it.held){
        it.vy += 0.55; // gravity
        it.vx *= 0.985; it.vy *= 0.995; it.vr *= 0.96;
        it.x += it.vx; it.y += it.vy; it.rot += it.vr;
        if(it.y > floorY){ it.y=floorY; it.vy *= -0.32; it.vx *= 0.82; it.vr *= 0.6; }
        if(it.y < -190){ it.y=-190; it.vy *= -0.3; }
        const maxX = innerWidth <= 1100 ? 36 : 420;
        if(it.x > maxX){ it.x=maxX; it.vx *= -0.35; }
        if(it.x < -maxX){ it.x=-maxX; it.vx *= -0.35; }
      }
      it.el.style.transform = `translate(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px) rotate(${it.rot.toFixed(1)}deg)`;
      if(Math.abs(it.vx)+Math.abs(it.vy)>0.25 || it.y<floorY-1) active=true;
    });
    // simple collisions push apart
    for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++){
      const a=items[i],b=items[j];
      const ra=a.el.getBoundingClientRect(), rb=b.el.getBoundingClientRect();
      const dx=(rb.left+rb.width/2)-(ra.left+ra.width/2), dy=(rb.top+rb.height/2)-(ra.top+ra.height/2);
      const d=Math.hypot(dx,dy), min=(ra.width+rb.width)/2*0.62;
      if(d>0.1 && d<min){
        const push=(min-d)/min*3.2;
        if(!a.held){a.vx-=dx/d*push;a.vy-=dy/d*push*0.5;}
        if(!b.held){b.vx+=dx/d*push;b.vy+=dy/d*push*0.5;}
      }
    }
    if(active || drag) requestAnimationFrame(tick); else running=false;
  };
  const start=()=>{if(!running){running=true;requestAnimationFrame(tick);}};
  items.forEach((it)=>{
    it.el.addEventListener('pointerdown',(e)=>{
      e.preventDefault();
      drag=it; it.held=true; it.vx=it.vy=it.vr=0;
      it.el.classList.add('grabbing');
      it.el.setPointerCapture(e.pointerId);
      lastX=e.clientX; lastY=e.clientY; lastT=performance.now();
      start();
    });
    it.el.addEventListener('pointermove',(e)=>{
      if(drag!==it) return;
      const now=performance.now(), dt=Math.max(1,now-lastT);
      const dx=e.clientX-lastX, dy=e.clientY-lastY;
      it.x+=dx; it.y+=dy;
      it.vx=dx/dt*16; it.vy=dy/dt*16; it.vr=dx*0.06;
      lastX=e.clientX; lastY=e.clientY; lastT=now;
      start();
    });
    const release=(e)=>{
      if(drag!==it) return;
      it.held=false; drag=null;
      it.el.classList.remove('grabbing');
      start();
    };
    it.el.addEventListener('pointerup',release);
    it.el.addEventListener('pointercancel',release);
    it.el.addEventListener('click',(e)=>{ if(Math.abs(it.x)+Math.abs(it.y)>8) e.preventDefault(); });
  });
})();

/* What I Do: dot follows snake line on scroll, details reveal when dot reaches */
(() => {
  const wrap = document.querySelector('.services');
  const img = document.querySelector('.services__path');
  const dot = document.querySelector('.services__end--start');
  const cards = [...document.querySelectorAll('.service')];
  if (!wrap || !img || !dot) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1496.49 1709.05');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M575.154 13.0012C575.154 13.0012 1221.34 -47.241 1289.15 214.002C1399.65 639.684 89.412 288.823 10.6535 721.502C-80.627 1222.97 1568.99 863 1486.49 1414C1440.03 1724.3 1163.71 1635.95 854.995 1692C583.766 1741.25 74.654 1593.5 74.654 1593.5');
  svg.appendChild(path);
  const len = path.getTotalLength();
  const thresholds = [0.08, 0.36, 0.64, 0.9];
  const update = () => {
    const r = wrap.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.05 - r.top) / (r.height * 0.8)));
    const pt = path.getPointAtLength(p * len);
    const ir = img.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    const x = ir.left - wr.left + pt.x / 1496.49 * ir.width;
    const y = ir.top - wr.top + pt.y / 1709.05 * ir.height;
    dot.style.left = x + 'px';
    dot.style.top = y + 'px';
    dot.style.transform = 'translate(-50%,-50%)';
    dot.style.opacity = p > 0.01 ? '1' : '0';
    cards.forEach((c) => {
      const badge = c.querySelector('.service__badge');
      if (!badge) return;
      const br2 = badge.getBoundingClientRect();
      const bx = br2.left - wr.left + br2.width / 2;
      const by = br2.top - wr.top + br2.height / 2;
      const near = Math.hypot(bx - x, by - y) < Math.max(70, ir.width * 0.055);
      if (near) c.classList.add('on');
      else if (p < 0.02) c.classList.remove('on');
    });
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();

/* Floating back to top visible from second section */
(() => {
  const a = document.createElement('a');
  a.className = 'back-to-top-float';
  a.href = '#top';
  a.setAttribute('aria-label', 'Back to top');
  a.innerHTML = '<img src="assets/arrow-up.svg" alt="">';
  document.body.appendChild(a);
  const update = () => a.classList.toggle('show', scrollY > innerHeight * 0.85);
  addEventListener('scroll', update, { passive: true });
  update();
})();

/* Works carousel drag to scroll */
(() => {
  const strip = document.querySelector('.works__strip');
  if (!strip) return;
  let down=false,startX=0,startL=0;
  strip.addEventListener('pointerdown',(e)=>{ if(innerWidth>1100) return; down=true; startX=e.clientX; startL=strip.scrollLeft; });
  addEventListener('pointermove',(e)=>{ if(down) strip.scrollLeft = startL - (e.clientX-startX); });
  addEventListener('pointerup',()=>down=false);
})();

/* Works carousel prev/next buttons + robust drag */
(() => {
  const strip = document.querySelector('.works__strip');
  if (!strip) return;
  strip.setAttribute('data-lenis-prevent', '');
  const nav = document.createElement('div');
  nav.className = 'works__nav';
  nav.innerHTML = '<button type="button" aria-label="Previous project">&#8592;</button><button type="button" aria-label="Next project">&#8594;</button>';
  strip.after(nav);
  const step = () => Math.min(strip.clientWidth * 0.82, 340);
  nav.children[0].addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: 'smooth' }));
  nav.children[1].addEventListener('click', () => strip.scrollBy({ left: step(), behavior: 'smooth' }));
})();



/* Yellow dot above What I Do grows to cover section */
(() => {
  const sec = document.querySelector('.expertise');
  if (!sec) return;
  const d = document.createElement('div');
  d.className = 'expertise__grow-dot';
  sec.prepend(d);
  const update = () => {
    const r = sec.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (innerHeight * 1.45)));
    d.style.transform = `translate(-50%,-50%) scale(${0.012 + p * p * 3.2})`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();


/* Selected Works blade cards (extracted into section) */
(() => {
  const sec = document.querySelector('.works');
  const pin = document.getElementById('worksPin');
  if (!sec || !pin) return;
const CARDS = [
      { title: "Man About Town", sub: "Identity & Motion", category: "Branding", year: "2025", desc: "Minimalist visual system paired with razor-sharp vertical layouts and high-contrast editorial typography.", edge: "#00e5ff", bg: "linear-gradient(165deg, #06283d 0%, #00b4d8 52%, #001427 100%)", pattern: "rings" },
      { title: "Crimson Study", sub: "Art Direction", category: "Print & Web", year: "2025", desc: "Layered crimson gradients and tactile dark-room grain built for an exhibition landing page.", edge: "#ff3366", bg: "linear-gradient(170deg, #ff0844 0%, #700222 55%, #160008 100%)", pattern: "bars" },
      { title: "Solar Drift", sub: "Interactive Archive", category: "Web Design", year: "2026", desc: "A chronological archive that rotates razor-thin year markers into full-screen case studies on click.", edge: "#ffb703", bg: "linear-gradient(155deg, #f77f00 0%, #fcbf49 48%, #241300 100%)", pattern: "waves" },
      { title: "Ultraviolet", sub: "Spatial Prototype", category: "3D UI", year: "2025", desc: "Exploring depth-sorted card spines using pure CSS perspective and smooth requestAnimationFrame easing.", edge: "#d500f9", bg: "linear-gradient(160deg, #7b2cbf 0%, #e0aaff 50%, #10002b 100%)", pattern: "grid" },
      { title: "Cobalt Signal", sub: "Design System", category: "Product", year: "2026", desc: "Modular dark-mode primitives calibrated for crisp contrast across ultra-wide and mobile viewports.", edge: "#3a86ff", bg: "linear-gradient(170deg, #023e8a 0%, #3a86ff 55%, #03045e 100%)", pattern: "bars" },
      { title: "Velvet Haze", sub: "Editorial Series", category: "Photography", year: "2024", desc: "Soft atmospheric gradients framing minimalist portrait essays in a continuous horizontal deck.", edge: "#ff758f", bg: "linear-gradient(165deg, #654ea3 0%, #eaafc8 55%, #1f142e 100%)", pattern: "rings" },
      { title: "Emerald Grid", sub: "Architecture Portal", category: "Web App", year: "2025", desc: "Thin blueprint-inspired blades that fan open to expose floor plans, specs, and project notes.", edge: "#06d6a0", bg: "linear-gradient(168deg, #0f766e 0%, #34d399 48%, #041d19 100%)", pattern: "grid" },
      { title: "Monochrome 08", sub: "Type Specimen", category: "Typography", year: "2026", desc: "Variable font weight studies presented inside a serene edge-on gallery with zero UI clutter.", edge: "#e5e5e5", bg: "linear-gradient(165deg, #4b5563 0%, #1f2937 52%, #030712 100%)", pattern: "bars" },
      { title: "Amber Echo", sub: "Campaign Microsite", category: "Direction", year: "2025", desc: "Warm tungsten tones cutting cleanly through pure black canvas space with subtle glow falloff.", edge: "#fb8500", bg: "linear-gradient(160deg, #dc2f02 0%, #faa307 52%, #1d0900 100%)", pattern: "waves" },
      { title: "Glacier Line", sub: "Visual Research", category: "Editorial", year: "2026", desc: "High-key icy cyan edges designed to draw the eye smoothly along the scrolling 3D horizon.", edge: "#48cae4", bg: "linear-gradient(170deg, #0077b6 0%, #90e0ef 50%, #02111b 100%)", pattern: "rings" },
      { title: "The New Now", sub: "Flagship Concept", category: "Featured", year: "2026", desc: "Our centerpiece perspective card: a razor-thin cyan blade that unfolds into a full detail view on click.", edge: "#00f2fe", bg: "linear-gradient(175deg, #00f2fe 0%, #007d8a 42%, #020c12 100%)", pattern: "waves" },
      { title: "Neon Pulse", sub: "Nightlife Guide", category: "Culture", year: "2025", desc: "Electric magenta accents balanced against pure OLED black for crisp nighttime readability.", edge: "#f72585", bg: "linear-gradient(165deg, #b5179e 0%, #f72585 52%, #17001a 100%)", pattern: "grid" },
      { title: "Slate Horizon", sub: "Portfolio Deck", category: "Product", year: "2024", desc: "Restrained cool-blue geometry that puts typography and imagery first inside a compact scroll band.", edge: "#60a5fa", bg: "linear-gradient(165deg, #1e3a8a 0%, #60a5fa 50%, #0b1120 100%)", pattern: "bars" },
      { title: "Copper Frame", sub: "Industrial Study", category: "3D UI", year: "2025", desc: "Metallic amber reflections modeled with soft directional gradients and zero heavy WebGL shaders.", edge: "#f4a261", bg: "linear-gradient(160deg, #9c4221 0%, #f4a261 52%, #1b0b04 100%)", pattern: "rings" },
      { title: "Acid Mint", sub: "Launch Teaser", category: "Motion", year: "2026", desc: "High-energy lime blades spaced tightly to create rhythmic vertical moiré while scrolling fast.", edge: "#a3e635", bg: "linear-gradient(168deg, #3f6212 0%, #a3e635 48%, #0c1403 100%)", pattern: "grid" },
      { title: "Indigo Shift", sub: "Editorial Index", category: "Web Design", year: "2025", desc: "Smooth perspective rotation transitions that keep focus tightly locked on the active vertical slice.", edge: "#818cf8", bg: "linear-gradient(165deg, #312e81 0%, #818cf8 52%, #09081c 100%)", pattern: "waves" },
      { title: "Coral Drift", sub: "Digital Lookbook", category: "Fashion", year: "2025", desc: "Tailored for seasonal lookbooks where each item stands as a slim color-coded spine until opened.", edge: "#fb7185", bg: "linear-gradient(170deg, #be123c 0%, #fb7185 52%, #1a0308 100%)", pattern: "rings" },
      { title: "Signal Zero", sub: "Hardware Launch", category: "Product", year: "2026", desc: "Minimalist technical specs revealed cleanly once a visitor clicks an edge-on product blade.", edge: "#22d3ee", bg: "linear-gradient(165deg, #0e7490 0%, #22d3ee 50%, #031318 100%)", pattern: "bars" },
      { title: "Orchid Dust", sub: "Visual Essay", category: "Art", year: "2024", desc: "Subtle violet luminosity with softened top edges for calm, gallery-grade browsing.", edge: "#c084fc", bg: "linear-gradient(165deg, #581c87 0%, #c084fc 52%, #12041f 100%)", pattern: "waves" },
      { title: "Rust & Ash", sub: "Material Library", category: "Archive", year: "2025", desc: "Rich terracotta and charcoal palettes indexed as thin horizontal-scroll sample plates.", edge: "#ea580c", bg: "linear-gradient(165deg, #9a3412 0%, #fb923c 50%, #1c0802 100%)", pattern: "grid" },
      { title: "Ice Circuit", sub: "Frontend Lab", category: "Code", year: "2026", desc: "GPU-friendly transform3d math with zero dependencies, ready for WordPress, Webflow, or vanilla HTML.", edge: "#38bdf8", bg: "linear-gradient(165deg, #075985 0%, #38bdf8 50%, #020e17 100%)", pattern: "bars" },
      { title: "Gold Leaf", sub: "Collector Edition", category: "Branding", year: "2026", desc: "Luminous metallic accents crafted for high-impact hero sections and featured project carousels.", edge: "#facc15", bg: "linear-gradient(165deg, #854d0e 0%, #facc15 52%, #171002 100%)", pattern: "rings" },
      { title: "Deep Sea", sub: "Soundscape Index", category: "Interactive", year: "2025", desc: "Slow teal depth layers designed to feel calm, tactile, and responsive to gentle trackpad flicks.", edge: "#2dd4bf", bg: "linear-gradient(165deg, #115e59 0%, #2dd4bf 50%, #041615 100%)", pattern: "waves" },
      { title: "Final Frame", sub: "Closing Showcase", category: "Featured", year: "2026", desc: "A balanced crimson-magenta bookend closing the 24-card 3D perspective deck.", edge: "#f43f5e", bg: "linear-gradient(165deg, #881337 0%, #f43f5e 52%, #170208 100%)", pattern: "grid" }
    ];
const PATTERN_SVGS = {
      rings: `<svg viewBox="0 0 240 420" preserveAspectRatio="xMidYMid slice"><circle cx="120" cy="145" r="54" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.2"/><circle cx="120" cy="145" r="88" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1"/><circle cx="120" cy="310" r="64" fill="rgba(255,255,255,0.06)"/></svg>`,
      bars: `<svg viewBox="0 0 240 420" preserveAspectRatio="xMidYMid slice"><rect x="34" y="40" width="10" height="340" fill="rgba(255,255,255,0.16)"/><rect x="68" y="90" width="5" height="240" fill="rgba(255,255,255,0.3)"/><rect x="108" y="20" width="22" height="380" fill="rgba(255,255,255,0.12)"/><rect x="164" y="100" width="7" height="210" fill="rgba(255,255,255,0.25)"/><rect x="196" y="60" width="12" height="300" fill="rgba(255,255,255,0.15)"/></svg>`,
      waves: `<svg viewBox="0 0 240 420" preserveAspectRatio="xMidYMid slice"><path d="M-20 90 Q120 10 260 90" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><path d="M-20 175 Q120 95 260 175" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/><path d="M-20 260 Q120 180 260 260" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="1.4"/></svg>`,
      grid: `<svg viewBox="0 0 240 420" preserveAspectRatio="xMidYMid slice"><line x1="0" y1="84" x2="240" y2="84" stroke="rgba(255,255,255,0.2)"/><line x1="0" y1="168" x2="240" y2="168" stroke="rgba(255,255,255,0.2)"/><line x1="0" y1="252" x2="240" y2="252" stroke="rgba(255,255,255,0.2)"/><line x1="0" y1="336" x2="240" y2="336" stroke="rgba(255,255,255,0.2)"/><line x1="80" y1="0" x2="80" y2="420" stroke="rgba(255,255,255,0.14)"/><line x1="160" y1="0" x2="160" y2="420" stroke="rgba(255,255,255,0.14)"/></svg>`
    };
  const deck = document.getElementById('deck');
  const ambientGlow = document.getElementById('ambientGlow');
  const focusTitle = document.getElementById('focusTitle');
  const focusSub = document.getElementById('focusSub');
  const counterLabel = document.getElementById('counterLabel');
  const progressThumb = document.getElementById('progressThumb');
  const detailBackdrop = document.getElementById('detailBackdrop');
  document.body.appendChild(detailBackdrop);
  const detailPreviewCard = document.getElementById('detailPreviewCard');
  const detailPreviewArt = document.getElementById('detailPreviewArt');
  const detailEyebrow = document.getElementById('detailEyebrow');
  const detailTitle = document.getElementById('detailTitle');
  const detailSubtitle = document.getElementById('detailSubtitle');
  const detailDescription = document.getElementById('detailDescription');
  const detailCategory = document.getElementById('detailCategory');
  const detailYear = document.getElementById('detailYear');
  const detailIndex = document.getElementById('detailIndex');
  const clamp = (v,a,b) => Math.min(Math.max(v,a),b);
  const depth = 800, edgeW = 1.5;
  let bladeSpacing = 130, start = 0, end = 0, headH = 0, trackH = 0;
  let scrollCurrent = 0, lastFocused = -1, activeDetailIdx = null;
  let isDragging = false, dragStartX = 0, dragLastX = 0, dragMoved = false;
  const cardEls = [];

  deck.innerHTML = CARDS.map((card,i) => `
    <div class="blade-card" role="button" tabindex="-1" data-index="${i}" style="--blade-glow:${card.edge}" aria-label="Open ${card.title}" onclick="window.__openBlade&&window.__openBlade(${i})">
      <span class="blade-face">
        <span class="blade-art" style="background:${card.bg}">${PATTERN_SVGS[card.pattern]}</span>
        <span class="blade-shade"></span>
        <span class="blade-face-content">
          <span class="blade-num">${String(i+1).padStart(2,'0')}</span>
          <span class="blade-title">${card.title}</span>
          <span class="blade-sub">${card.sub}</span>
        </span>
      </span>
      <span class="blade-edge" style="background:${card.edge}"></span>
    </div>`).join('');
  deck.querySelectorAll('.blade-card').forEach((el,idx) => {
    cardEls.push(el);
    el.addEventListener('click', e => { if (dragMoved) { e.preventDefault(); dragMoved=false; return; } openDetail(idx); });
  });

  window.__openBlade = openDetail;
  function openDetail(idx){
    const card = CARDS[idx]; if (!card) return;
    activeDetailIdx = idx;
    detailBackdrop.classList.add('open');
    detailBackdrop.setAttribute('aria-hidden','false');
    pin.classList.add('detail-open');
    if (window.__lenis && typeof window.__lenis.stop === 'function') window.__lenis.stop();
    detailPreviewCard.style.setProperty('--detail-glow', card.edge);
    detailPreviewArt.style.background = card.bg;
    detailPreviewArt.innerHTML = PATTERN_SVGS[card.pattern];
    detailEyebrow.textContent = card.category + ' \u2022 ' + String(idx+1).padStart(2,'0');
    detailTitle.textContent = card.title;
    detailSubtitle.textContent = card.sub;
    detailDescription.textContent = card.desc;
    detailCategory.textContent = card.category;
    detailYear.textContent = card.year;
    detailIndex.textContent = '#' + String(idx+1).padStart(2,'0');
    pin.style.setProperty('--blade-accent', card.edge);
    detailBackdrop.classList.add('open');
    detailBackdrop.setAttribute('aria-hidden','false');
  }
  function closeDetail(){
    activeDetailIdx = null;
    pin.classList.remove('detail-open');
    if (window.__lenis && typeof window.__lenis.start === 'function') window.__lenis.start();
    detailBackdrop.classList.remove('open');
    detailBackdrop.setAttribute('aria-hidden','true');
  }
  document.getElementById('detailCloseBtn').addEventListener('click', closeDetail);
  detailBackdrop.addEventListener('click', e => { if (e.target === detailBackdrop) closeDetail(); });
  document.getElementById('detailNextBtn').addEventListener('click', () => openDetail((activeDetailIdx+1)%CARDS.length));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDetail();
    if (activeDetailIdx !== null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft'))
      openDetail((activeDetailIdx + (e.key==='ArrowRight'?1:-1) + CARDS.length) % CARDS.length);
  });

  function measure(){
    bladeSpacing = innerWidth < 720 ? 72 : 130;
    start = Math.min(innerWidth / bladeSpacing / 2 - 0.5, (CARDS.length-1)/2);
    end = CARDS.length - 1;
    headH = pin.offsetTop;
    trackH = pin.offsetHeight + (end - start) * bladeSpacing;
    sec.style.setProperty('height', (headH + trackH) + 'px', 'important');
    if (window.__lenis && typeof window.__lenis.resize === 'function') window.__lenis.resize();
  }
  function update(){
    const r = sec.getBoundingClientRect();
    const range = Math.max(trackH - innerHeight, 1);
    const p = clamp((-r.top - headH) / range, 0, 1);
    scrollCurrent = start + p * (end - start);
  }
  function frame(){
    update();
    const clampedIdx = Math.round(clamp(scrollCurrent, 0, CARDS.length-1));
    if (clampedIdx !== lastFocused){
      lastFocused = clampedIdx;
      const c = CARDS[clampedIdx];
      focusTitle.textContent = c.title;
      const num = String(clampedIdx+1).padStart(2,'0') + ' / ' + CARDS.length;
      focusSub.textContent = num;
      counterLabel.textContent = num;
      ambientGlow.style.background = 'radial-gradient(circle at 50% 50%, ' + c.edge + '44, transparent 58%)';
    }
    const pct = (scrollCurrent - start) / Math.max(end - start, 1);
    progressThumb.style.transform = 'translateX(' + (clamp(pct,0,1)*86).toFixed(1) + 'px)';
    const isDetail = activeDetailIdx !== null;
    for (let i=0;i<cardEls.length;i++){
      const el = cardEls[i], dist = i - scrollCurrent, absDist = Math.abs(dist);
      const w = el.offsetWidth || 1;
      const face = Math.min(edgeW / w + absDist * 0.22, bladeSpacing * 0.98 / w);
      const rotateY = (dist < 0 ? 1 : -1) * Math.acos(clamp(face,-1,1)) * 180 / Math.PI;
      let opacity = Math.max(0.35, 1 - absDist * 0.07);
      if (isDetail) opacity = i === activeDetailIdx ? 0 : 0.08;
      el.style.transform = 'translate3d(' + (dist*bladeSpacing).toFixed(2) + 'px,0,0) perspective(' + depth + 'px) rotateY(' + rotateY.toFixed(2) + 'deg)';
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(Math.round(absDist*4));
      const edge = el.querySelector('.blade-edge');
      edge.style.transform = 'translateX(-50%) scaleX(' + (1/Math.max(face,0.001)).toFixed(2) + ')';
      edge.style.opacity = String(Math.max(0, 1 - absDist*1.2));
    }
  }
  function render(){ frame(); requestAnimationFrame(render); }
  addEventListener('scroll', frame, {passive:true});
  document.addEventListener('pointerdown', e => {
    if (activeDetailIdx !== null) return;
    const card = e.target.closest ? e.target.closest('.blade-card') : null;
    if (card) { openDetail(Number(card.dataset.index)); return; }
    const r = pin.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) return;
    let best = null, bestDist = 1e9;
    cardEls.forEach((el,i) => { const cr = el.getBoundingClientRect(); const d = Math.abs(e.clientX - (cr.left + cr.width/2)); if (e.clientY >= cr.top && e.clientY <= cr.bottom && d < bestDist) { bestDist = d; best = i; } });
    if (best !== null && bestDist < 90) openDetail(best);
  }, true);
  addEventListener('resize', measure);
  measure();
  frame();
  requestAnimationFrame(render);
})();
