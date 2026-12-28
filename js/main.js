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
    // 0 when About top reaches viewport bottom area, 1 near section end
    target = Math.max(0, Math.min(1, (vh * 0.5 - r.top) / (r.height * 1.5)));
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

/* Selected Works scroll accordion until last portfolio */
(() => {
  const sec = document.querySelector('.works');
  const strip = document.querySelector('.works__strip');
  if (!sec || !strip) return;
  const cards = [...strip.querySelectorAll('.work-card')];
  let cur = 0;
  const update = () => {
    if (innerWidth <= 1100) return;
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    const p = Math.max(0, Math.min(1, (-r.top - innerHeight*0.35) / (total - innerHeight*0.7)));
    cur += (p - cur) * 0.12;
    const focus = cur * (cards.length - 1);
    strip.style.position = (p>0 && p<1) ? 'fixed' : '';
    strip.style.top = (p>0 && p<1) ? '24vh' : '';
    strip.style.left = (p>0 && p<1) ? '0' : '';
    strip.style.right = (p>0 && p<1) ? '0' : '';
    strip.style.zIndex = '5';
    const weights = cards.map((c, i) => Math.exp(-Math.abs(i - focus) * 1.15) + 0.015);
    const sum = weights.reduce((a, b) => a + b, 0);
    cards.forEach((c, i) => {
      const w = weights[i] / sum * 96;
      c.style.setProperty('flex', '0 0 ' + w + '%', 'important');
    });
    if (Math.abs(p - cur) > 0.001) requestAnimationFrame(update);
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
