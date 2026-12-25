/* ================================================================
   SRISHTI KAPOOR — script.js
   Boot sequence → network canvas → parallax depth → all interactions
   ================================================================ */

'use strict';

/* ================================================================
   0.  UTILITY
   ================================================================ */
const $ = id => document.getElementById(id);
const qs = sel => document.querySelector(sel);
const qsa = sel => document.querySelectorAll(sel);

/* ================================================================
   1.  CUSTOM CURSOR
   ================================================================ */
const cDot  = $('cDot');
const cRing = $('cRing');
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  cDot.style.left = mx + 'px';
  cDot.style.top  = my + 'px';
});
(function ringLoop() {
  rx += (mx - rx) * 0.14;
  ry += (my - ry) * 0.14;
  cRing.style.left = rx + 'px';
  cRing.style.top  = ry + 'px';
  requestAnimationFrame(ringLoop);
})();
document.addEventListener('mouseover', e => {
  const t = e.target.closest('a,button,.folder-item,.chip,.folder,.contact-card,.j-cover,.folder-item,.stat-item');
  document.body.classList.toggle('hov', !!t);
});

/* ================================================================
   2.  SCROLL PROGRESS BAR
   ================================================================ */
window.addEventListener('scroll', () => {
  const prog = window.scrollY / (document.body.scrollHeight - window.innerHeight) * 100;
  const el = $('scrollProgress');
  if (el) el.style.width = prog + '%';
}, { passive: true });

/* ================================================================
   3.  NETWORK / CONSTELLATION CANVAS  (fixed background)
   ================================================================ */
const netC = $('netCanvas');
const netCtx = netC.getContext('2d');

let netW, netH, nodes = [], mouse = { x: -9999, y: -9999 };
const NODE_COUNT  = 90;
const MAX_DIST    = 140;
const NETWORK_COLORS = [
  'rgba(255,160,130,',
  'rgba(255,160,130,',
  'rgba(255,160,130,',
  'rgba(255,193,145,',
  'rgba(255,193,145,',
  'rgba(240,153,185,',
  'rgba(160,177,245,',
];
const reduceNetworkMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function resizeNet() {
  netW = netC.width  = window.innerWidth;
  netH = netC.height = window.innerHeight;
}

function makeNodes() {
  nodes = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    const baseRadius = Math.random() * 1.8 + 0.6;
    nodes.push({
      x:  Math.random() * netW,
      y:  Math.random() * netH,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r:  baseRadius,
      pulse: Math.random() * Math.PI * 2,   // phase offset for glow pulse
      color: NETWORK_COLORS[Math.floor(Math.random() * NETWORK_COLORS.length)],
    });
  }
}

/* Scroll depth: as user scrolls the canvas parallax-zooms (falling in effect) */
let scrollDepth = 0;
window.addEventListener('scroll', () => {
  scrollDepth = window.scrollY;
}, { passive: true });

function drawNet() {
  netCtx.clearRect(0, 0, netW, netH);

  // Depth zoom: scale nodes outward as if we're falling in
  const depthFactor = 1 + scrollDepth * 0.0004;
  const ox = netW / 2, oy = netH / 2;  // zoom origin

  netCtx.save();
  netCtx.translate(ox, oy);
  netCtx.scale(depthFactor, depthFactor);
  netCtx.translate(-ox, -oy);

  // Move nodes
  nodes.forEach(n => {
    n.x += n.vx; n.y += n.vy;
    n.pulse += 0.022;
    if (n.x < 0 || n.x > netW) n.vx *= -1;
    if (n.y < 0 || n.y > netH) n.vy *= -1;

    // Mouse repel
    const dxM = n.x - mouse.x, dyM = n.y - mouse.y;
    const dm  = Math.hypot(dxM, dyM);
    if (dm < 100 && dm > 0) {
      n.x += (dxM / dm) * 0.8;
      n.y += (dyM / dm) * 0.8;
    }
  });

  // Draw connections
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const d  = Math.sqrt(dx * dx + dy * dy);
      if (d < MAX_DIST) {
        const alpha = (1 - d / MAX_DIST) * 0.22;
        netCtx.beginPath();
        netCtx.strokeStyle = NETWORK_COLORS[(i + j) % NETWORK_COLORS.length] + alpha + ')';
        netCtx.lineWidth   = 0.8;
        netCtx.moveTo(nodes[i].x, nodes[i].y);
        netCtx.lineTo(nodes[j].x, nodes[j].y);
        netCtx.stroke();
      }
    }
  }

  // Draw nodes
  nodes.forEach(n => {
    const glow   = 0.5 + 0.5 * Math.sin(n.pulse);
    const radius = n.r + glow * 1.2;
    netCtx.beginPath();
    netCtx.arc(n.x, n.y, radius, 0, Math.PI * 2);
    netCtx.fillStyle = n.color + (0.35 + glow * 0.45) + ')';
    netCtx.fill();
  });

  netCtx.restore();
  if (!reduceNetworkMotion.matches) requestAnimationFrame(drawNet);
}

document.addEventListener('mousemove', e => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

window.addEventListener('resize', () => { resizeNet(); makeNodes(); });
resizeNet();
makeNodes();
drawNet();

/* ================================================================
   4.  BOOT SEQUENCE
   ================================================================ */
const boot     = $('boot');
const bootCvs  = $('bootCanvas');
const bCtx     = bootCvs.getContext('2d');
const bl1      = $('bl1');
const bl2      = $('bl2');
const bootName = $('bootName');

bootCvs.width  = window.innerWidth;
bootCvs.height = window.innerHeight;

/* typewriter helper */
function typeInto(el, text, perChar = 42) {
  return new Promise(resolve => {
    el.classList.add('on');
    el.textContent = '';
    let i = 0;
    function next() {
      if (i < text.length) {
        el.textContent += text[i++];
        setTimeout(next, perChar + Math.random() * 28);
      } else {
        resolve();
      }
    }
    next();
  });
}

/* exploding dots on boot canvas */
function spawnBootDots(n) {
  bootCvs.style.opacity = '1';
  const cw = bootCvs.width, ch = bootCvs.height;
  const cx = cw / 2, cy = ch / 2;
  const particles = [];

  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3.5 + 1;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      r: Math.random() * 2 + 0.5,
    });
  }

  function draw() {
    bCtx.clearRect(0, 0, cw, ch);
    let alive = false;
    particles.forEach(p => {
      if (p.life <= 0) return;
      p.x    += p.vx;
      p.y    += p.vy;
      p.vx   *= 0.97;
      p.vy   *= 0.97;
      p.life -= 0.018;
      alive = true;

      bCtx.beginPath();
      bCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      bCtx.fillStyle = `rgba(255,160,130,${p.life * 0.85})`;
      bCtx.fill();
    });
    if (alive) requestAnimationFrame(draw);
    else bCtx.clearRect(0, 0, cw, ch);
  }
  draw();
}

async function runBoot() {
  // Phase 1: white dot in center
  bootCvs.style.opacity = '1';
  const cx = bootCvs.width / 2, cy = bootCvs.height / 2;
  let dotR = 3;
  function expandDot() {
    bCtx.clearRect(0, 0, bootCvs.width, bootCvs.height);
    bCtx.beginPath();
    bCtx.arc(cx, cy, dotR, 0, Math.PI * 2);
    bCtx.fillStyle = '#fff';
    bCtx.shadowBlur  = dotR * 3;
    bCtx.shadowColor = '#fff';
    bCtx.fill();
    bCtx.shadowBlur = 0;
  }
  expandDot();

  await delay(320);

  // Phase 2: typing
  await typeInto(bl1, 'initializing...', 38);
  await delay(180);
  await typeInto(bl2, 'loading mind: srishti_kapoor', 34);
  await delay(320);

  // Phase 3: dot expands and shoots particles
  await new Promise(res => {
    let frame = 0;
    function grow() {
      dotR = 3 + frame * 2.8;
      bCtx.clearRect(0, 0, bootCvs.width, bootCvs.height);
      if (dotR < 60) {
        bCtx.beginPath();
        bCtx.arc(cx, cy, dotR, 0, Math.PI * 2);
        const alpha = Math.max(0, 1 - dotR / 60);
        bCtx.fillStyle = `rgba(255,255,255,${alpha})`;
        bCtx.fill();
        frame++;
        requestAnimationFrame(grow);
      } else {
        spawnBootDots(220);
        res();
      }
    }
    grow();
  });

  // Phase 4: name blast
  await delay(160);
  bootName.classList.add('reveal');
  await delay(900);

  // Phase 5: fade out boot, show site
  boot.classList.add('fade-out');
  const sidebar = $('sidebar');
  const main    = $('mainContent');
  if (sidebar) sidebar.classList.add('visible');
  if (main)    main.classList.add('visible');
  await delay(900);
}

const delay = ms => new Promise(r => setTimeout(r, ms));
runBoot();

/* ================================================================
   5.  PARALLAX DEPTH SCROLL  (hero "falling into the well")
   ================================================================ */
function handleParallaxScroll() {
  const sy = window.scrollY;

  // Hero content drifts up and fades as you scroll out
  const heroEl = $('hero');
  if (heroEl) {
    const heroH = heroEl.offsetHeight;
    const prog  = Math.min(sy / heroH, 1);
    const hLeft = heroEl.querySelector('.hero-left');
    const hRight= heroEl.querySelector('.hero-right');
    if (hLeft)  {
      hLeft.style.transform  = `translateY(${prog * 80}px)`;
      hLeft.style.opacity    = (1 - prog * 1.4).toString();
    }
    if (hRight) {
      hRight.style.transform = `translateY(${prog * 120}px)`;
      hRight.style.opacity   = (1 - prog * 1.6).toString();
    }
  }

  // Photo background (if active): subtle parallax
  const photo = $('photoBg');
  if (photo) {
    photo.style.transform = `translateY(${sy * 0.15}px)`;
  }
}

window.addEventListener('scroll', handleParallaxScroll, { passive: true });

/* ================================================================
   6.  NAV ACTIVE TRACKING  (IntersectionObserver)
   ================================================================ */
const sections = qsa('section[id]');
const navLinks  = qsa('.nav-link[data-sec]');

const navObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(n => n.classList.remove('active'));
      const a = qs(`.nav-link[data-sec="${e.target.id}"]`);
      if (a) a.classList.add('active');
    }
  });
}, { threshold: 0.28 });

sections.forEach(s => navObs.observe(s));

navLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const sec = document.getElementById(link.dataset.sec);
    if (sec) sec.scrollIntoView({ behavior: 'smooth' });
  });
});

/* ================================================================
   7.  SCROLL REVEAL  (generic [data-rev])
   ================================================================ */
const revObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('vis'); });
}, { threshold: 0.1 });
qsa('[data-rev]').forEach(el => revObs.observe(el));

/* Education stagger */
const eduObs = new IntersectionObserver(entries => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('vis'), i * 130);
  });
}, { threshold: 0.1 });
qsa('[data-edu]').forEach(el => eduObs.observe(el));

/* Experience stagger */
const expObs = new IntersectionObserver(entries => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('vis'), i * 110);
  });
}, { threshold: 0.1 });
qsa('[data-exp]').forEach(el => expObs.observe(el));

/* ================================================================
   8.  STATS COUNTER ANIMATION
   ================================================================ */
const statTargets = {
  sLc:   { from: 0,   to: 100,  suffix: '+', decimals: 0  },
  sGpa:  { from: 0,   to: 9.33, suffix: '',  decimals: 2  },
  sProj: { from: 0,   to: 4,    suffix: '',  decimals: 0  },
  sLang: { from: 0,   to: 8,    suffix: '',  decimals: 0  },
};

function animateCounter(el, target, duration = 1600) {
  const { from, to, suffix, decimals } = target;
  const start = performance.now();
  function tick(now) {
    const t    = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - t, 3);  // easeOutCubic
    const val  = from + (to - from) * ease;
    el.innerHTML = val.toFixed(decimals) + `<span style="color:#FFA080">${suffix}</span>`;
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const statsObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('vis');
      const id = e.target.querySelector('[id]')?.id;
      if (id && statTargets[id]) {
        animateCounter($(id), statTargets[id]);
      }
      statsObs.unobserve(e.target);
    }
  });
}, { threshold: 0.2 });
qsa('[data-stat]').forEach(el => statsObs.observe(el));

/* GitHub widgets fade in */
const ghObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('vis'); });
}, { threshold: 0.1 });
const ghW = $('ghWidgets');
if (ghW) ghObs.observe(ghW);

/* ================================================================
   9.  SKILLS SECTION — DARK GRID SNAPS IN
   ================================================================ */
const gridSection = qs('.section-dark-grid');
if (gridSection) {
  const gridObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) gridSection.classList.add('grid-active');
    });
  }, { threshold: 0.15 });
  gridObs.observe(gridSection);
}

/* ================================================================
   10.  SKILL CHIP MOUSE REPEL
   ================================================================ */
const skillsArea = $('skillsArea');
if (skillsArea) {
  skillsArea.addEventListener('mousemove', e => {
    qsa('.chip').forEach(chip => {
      const r  = chip.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width  / 2);
      const dy = e.clientY - (r.top  + r.height / 2);
      const d  = Math.hypot(dx, dy);
      const max = 100;
      if (d < max && d > 0) {
        const f = (max - d) / max;
        chip.style.transform  = `translate(${-dx/d*f*46}px,${-dy/d*f*46}px)`;
        chip.style.transition = 'transform .06s linear';
      } else {
        chip.style.transform  = 'translate(0,0)';
        chip.style.transition = 'transform .4s cubic-bezier(0.34,1.56,0.64,1)';
      }
    });
  });
  skillsArea.addEventListener('mouseleave', () => {
    qsa('.chip').forEach(c => {
      c.style.transform  = 'translate(0,0)';
      c.style.transition = 'transform .5s cubic-bezier(0.34,1.56,0.64,1)';
    });
  });
}

/* ================================================================
   11.  DOODLE CORNER PEEKERS
   ================================================================ */
const doodles = qsa('.doodle');
window.addEventListener('scroll', () => {
  const show = window.scrollY > 80;
  doodles.forEach(d => d.classList.toggle('peek', show));
}, { passive: true });

/* ================================================================
   12.  JOURNAL OPEN / CLOSE
   ================================================================ */
window.openJournal = function() {
  $('journal').classList.add('open');
  $('jLabel').textContent = 'scroll inside ↓';
};
window.closeJournal = function() {
  $('journal').classList.remove('open');
  $('jLabel').textContent = 'a little note from me ✦';
};

/* ================================================================
   13.  SPEECH BUBBLE CYCLE
   ================================================================ */
const bubbleMsgs = [
  'Hi there! ✦',
  'I love to code 💻',
  'Coffee = fuel ☕',
  'Let\'s build stuff!',
  'IoT + AI nerd 🤖',
  'I dance too 💃',
  '9.33 GPA 😌',
  'Controlled chaos ✦',
];
let bIdx = 0;
const bEl = $('bText');
if (bEl) {
  bEl.style.transition = 'opacity .25s';
  setInterval(() => {
    bEl.style.opacity = '0';
    setTimeout(() => {
      bIdx = (bIdx + 1) % bubbleMsgs.length;
      bEl.textContent = bubbleMsgs[bIdx];
      bEl.style.opacity = '1';
    }, 260);
  }, 2800);
}

/* ================================================================
   14.  MODALS
   ================================================================ */
window.openModal  = id => document.getElementById(id)?.classList.add('open');
window.closeModal = id => document.getElementById(id)?.classList.remove('open');

qsa('.overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape')
    qsa('.overlay.open').forEach(o => o.classList.remove('open'));
});

/* ================================================================
   15.  CONTACT COPY TO CLIPBOARD
   ================================================================ */
qsa('[data-copy]').forEach(card => {
  card.addEventListener('click', e => {
    e.preventDefault();
    navigator.clipboard.writeText(card.dataset.copy)
      .then(() => showToast('Copied to clipboard!'));
  });
});

function showToast(msg) {
  const t = $('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

/* ================================================================
   16.  DESKTOP CLOCK
   ================================================================ */
function tick() {
  const el = $('barTime');
  if (el) {
    el.textContent = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit', minute: '2-digit',
    });
  }
}
tick();
setInterval(tick, 30000);

/* ================================================================
   17.  SECTION BACKGROUND TRANSITIONS  (dark → light → dark)
       Smoothly changes body bg as user scrolls through sections
   ================================================================ */
const lightSections = qsa('.section-light');
const darkSections  = qsa('.section-dark-grid');

const bgObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    // If we just entered a light section, keep the dark bg colour for the
    // #hero / #stats area and shift smoothly for the light sections
    // (light sections have their own bg:rgba(..,0.97) so body bg barely shows)
  });
}, { threshold: 0.3 });
[...lightSections, ...darkSections].forEach(s => bgObs.observe(s));

/* ================================================================
   18.  SMOOTH PAGE-ENTRY ANIMATION (stagger hero children)
   ================================================================ */
window.addEventListener('load', () => {
  const heroKids = qsa('#hero .hero-left > *, #hero .hero-right > *');
  heroKids.forEach((el, i) => {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = `opacity .55s ease ${0.8 + i * 0.12}s,
                            transform .55s cubic-bezier(0.34,1.56,0.64,1) ${0.8 + i * 0.12}s`;
    setTimeout(() => {
      el.style.opacity   = '1';
      el.style.transform = 'translateY(0)';
    }, 20);
  });
});

/* ================================================================
   19.  CANVAS RESIZE
   ================================================================ */
window.addEventListener('resize', () => {
  netW = netC.width  = window.innerWidth;
  netH = netC.height = window.innerHeight;
  bootCvs.width  = window.innerWidth;
  bootCvs.height = window.innerHeight;
  makeNodes();
});