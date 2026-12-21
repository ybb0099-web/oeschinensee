/* Oeschinensee · site.js */
(() => {
'use strict';
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const mobile = () => innerWidth < 900;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const TZ = 'Europe/Zurich';
const hasGSAP = typeof gsap !== 'undefined';
if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

/* ============ smooth scroll ============ */
let lenis = null;
if (!reduce && typeof Lenis !== 'undefined' && hasGSAP) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const el = $(id); if (!el) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  if (id === '#main') $('#main').focus?.();
}));

/* ============ still mode ============ */
const stillBtn = $('#stillbtn');
stillBtn.addEventListener('click', () => {
  const on = !root.classList.contains('still');
  root.classList.toggle('still', on);
  stillBtn.setAttribute('aria-pressed', on);
});

/* ============ season ============ */
const seasonBtn = $('#seasonbtn');
const listeners = [];
function setSeason(s, x = innerWidth / 2, y = innerHeight / 2) {
  if (root.dataset.season === s) return;
  const apply = () => { root.dataset.season = s; listeners.forEach(f => f(s)); };
  if (!document.startViewTransition || reduce) return apply();
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 1100, easing: 'cubic-bezier(.2,.7,.1,1)', pseudoElement: '::view-transition-new(root)' });
  });
}
const other = () => root.dataset.season === 'winter' ? 'summer' : 'winter';
seasonBtn.addEventListener('click', e => setSeason(other(), e.clientX, e.clientY));
$('#switchhint').addEventListener('click', e => setSeason(other(), e.clientX, e.clientY));
document.querySelector('meta[name="theme-color"]').content = root.dataset.season === 'winter' ? '#0A1424' : '#EFE6D2';
listeners.push(s => { document.querySelector('meta[name="theme-color"]').content = s === 'winter' ? '#0A1424' : '#EFE6D2'; });

/* ============ header: hide on scroll down ============ */
const top = $('#top');
top.classList.add('solid');
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  top.classList.toggle('hide', y > lastY && y > 300);
  lastY = y;
}, { passive: true });

/* ============ custom cursor ============ */
const cur = $('#cursor'), curLbl = $('#cursorlbl');
if (fine && !reduce) {
  root.classList.add('has-cursor');
  let mx = -100, my = -100, cx = -100, cy = -100;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; cur.classList.add('on'); }, { passive: true });
  addEventListener('pointerdown', () => cur.classList.add('down'));
  addEventListener('pointerup', () => cur.classList.remove('down'));
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  (function loop() {
    cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
    cur.style.transform = `translate(${cx}px,${cy}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-cursor], a, button');
    if (t) { curLbl.textContent = t.dataset.cursor || ''; cur.classList.toggle('lbl', !!t.dataset.cursor); }
    else { cur.classList.remove('lbl'); curLbl.textContent = ''; }
  });
}

/* ============ magnetic ============ */
if (fine && !reduce) $$('[data-magnetic]').forEach(b => {
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.28, y = (e.clientY - r.top - r.height / 2) * 0.38;
    b.style.transform = `translate(${x}px,${y}px)`;
  });
  b.addEventListener('pointerleave', () => { b.style.transition = 'transform .6s cubic-bezier(.2,.7,.1,1)'; b.style.transform = ''; setTimeout(() => b.style.transition = '', 600); });
});

/* ============ tilt + glare ============ */
if (fine && !reduce) $$('[data-tilt]').forEach(el => {
  const target = el.classList.contains('board-wrap') ? $('.diorama', el) : el;
  if (!target.querySelector('.glare')) { const g = document.createElement('i'); g.className = 'glare'; target.appendChild(g); }
  const max = el.classList.contains('board-wrap') ? 5 : 9;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    target.style.transform = `rotateY(${(px - .5) * max * 2}deg) rotateX(${(.5 - py) * max * 2}deg)`;
    target.style.setProperty('--gx', px * 100 + '%'); target.style.setProperty('--gy', py * 100 + '%');
  });
  el.addEventListener('pointerleave', () => {
    target.style.transition = 'transform .9s cubic-bezier(.2,.7,.1,1)'; target.style.transform = '';
    setTimeout(() => target.style.transition = '', 900);
  });
});

/* ============ wordmark: letters lift near the cursor ============ */
const wm = $('#wordmark');
wm.innerHTML = [...'OESCHINEN'].map((c, i) => `<span class="ch">${i === 4 ? `<em>${c}</em>` : c}</span>`).join('');
const chars = $$('.ch', wm);
function fitWord(el, frac) {
  el.style.fontSize = '100px';
  const w = el.scrollWidth;
  el.style.fontSize = (100 * innerWidth * frac / w) + 'px';
}
const fitAll = () => { fitWord(wm, mobile() ? .9 : .88); const fw = $('.foot-word'), cs = getComputedStyle(fw.parentElement); fitWord(fw, (fw.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / innerWidth); };
document.fonts.ready.then(fitAll); addEventListener('resize', fitAll);
if (fine && !reduce) {
  addEventListener('pointermove', e => {
    if (scrollY > innerHeight) return;
    chars.forEach(ch => {
      const r = ch.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      const k = Math.max(0, 1 - d / 320);
      ch.style.transform = `translateY(${-k * 34}px) rotate(${(e.clientX - (r.left + r.width / 2)) / 60 * k}deg)`;
    });
  }, { passive: true });
}

/* ============ FILM: scroll-driven frames ============ */
const N = 301;
const cv = $('#filmcv'), ctx = cv.getContext('2d');
const dir = mobile() ? 'm' : 'd';
const frames = new Array(N);
let current = 0, drawn = -1;
const src = i => `film/${dir}/${String(i + 1).padStart(3, '0')}.webp`;
function load(i) {
  return new Promise(res => {
    if (frames[i]) return res();
    const im = new Image(); im.decoding = 'async'; im.src = src(i);
    im.onload = () => { frames[i] = im; res(); }; im.onerror = res;
  });
}
function sizeCanvas() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
  drawn = -1; draw(current);
}
function nearest(i) {
  for (let d = 0; d < N; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
  return -1;
}
function draw(i) {
  const k = nearest(i); if (k < 0 || k === drawn) return;
  const im = frames[k], W = cv.width, H = cv.height;
  const s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
  ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  drawn = k;
}
addEventListener('resize', sizeCanvas);

const firstPass = []; for (let i = 0; i < N; i += 6) firstPass.push(i); firstPass.push(N - 1);
async function loadRest() {
  for (const step of [3, 1]) {
    const batch = []; for (let i = 0; i < N; i += step) if (!frames[i]) batch.push(i);
    for (let j = 0; j < batch.length; j += 8) await Promise.all(batch.slice(j, j + 8).map(load));
  }
}

/* ============ loader ============ */
const ld = $('#loader'), ldn = $('#ldn'), ldbar = $('#ldbar');
let loaded = 0;
function loaderProgress(p) {
  ldbar.style.width = (p * 100) + '%';
  ldn.textContent = Math.round(1203 + (1578 - 1203) * p);
}
async function boot() {
  if (reduce) { root.classList.add('no-canvas'); ld.remove(); afterBoot(); return; }
  const t0 = performance.now();
  const total = firstPass.length;
  const timeout = new Promise(r => setTimeout(r, 6000));
  const all = Promise.all(firstPass.map(i => load(i).then(() => loaderProgress(++loaded / total))));
  await Promise.race([all, timeout]);
  const wait = Math.max(0, 1500 - (performance.now() - t0));
  await new Promise(r => setTimeout(r, wait));
  loaderProgress(1);
  sizeCanvas();
  if (hasGSAP) {
    gsap.to(ld, { clipPath: 'circle(0% at 50% 50%)', duration: 1.2, ease: 'expo.inOut', delay: .25, onComplete: () => ld.remove() });
    gsap.from(chars, { yPercent: 110, opacity: 0, duration: 1.2, stagger: .06, ease: 'expo.out', delay: .7 });
    gsap.from('.hero-kicker, .hero-h1, .hero .hero-cta, .stamp', { y: 30, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out', delay: 1.1 });
  } else ld.remove();
  ld.classList.add('done');
  afterBoot();
  loadRest();
}

function afterBoot() {
  if (!hasGSAP) return;
  const chaps = $$('.chap');
  const rail = $$('.film-rail span');
  const prog = $('#filmprog'), fcount = $('#filmframe'), scrim = $('.scrim'), hero = $('#hero');
  if (!reduce) {
    ScrollTrigger.create({
      trigger: '#film', start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate(self) {
        const p = self.progress;
        current = Math.min(N - 1, Math.round(p * (N - 1)));
        draw(current);
        fcount.textContent = `FRAME ${String(current + 1).padStart(3, '0')} / ${N}`;
        prog.style.setProperty('--p', p);
        rail.forEach((s, i) => s.classList.toggle('on', Math.min(4, Math.floor(p * 5)) === i));
        heroFx.active(p < 0.09);
        const h = Math.max(0, 1 - p / 0.07);
        hero.style.opacity = h; hero.style.transform = `translateY(${-(1 - h) * 60}px)`;
        hero.style.visibility = h <= 0 ? 'hidden' : 'visible';
        scrim.style.opacity = Math.min(1, Math.max(0, (p - 0.24) / 0.08));
        chaps.forEach((c, i) => {
          const a = +c.dataset.from, b = +c.dataset.to;
          const fade = 0.03;
          let o = 0;
          if (p >= a && p <= b) o = Math.min(1, (p - a) / fade, (b - p) / fade);
          c.style.opacity = o; c.style.visibility = o > 0.01 ? 'visible' : 'hidden';
          c.style.transform = `translateY(${(1 - o) * 30}px)`;
          c.classList.toggle('dark', i === 0);
        });
      }
    });
  }

  /* reveals */
  $$('.sec-head > *, .now-head > *, .do-head > *, .go-head > *, .now-grid > *, .origins, .go-grid > *, .foot-cols > div').forEach(el => el.classList.add('rv'));
  ScrollTrigger.batch('.rv', { start: 'top 88%', once: true, onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .08, ease: 'expo.out' }) });
  gsap.utils.toArray('.card').forEach((c, i) => gsap.from(c, { y: 80, opacity: 0, rotate: i % 2 ? 2 : -2, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.cards', start: 'top 85%' }, delay: (i % 3) * .1 }));

  /* parallax */
  gsap.to('.go-bg img', { yPercent: -16, ease: 'none', scrollTrigger: { trigger: '.go', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.w-base img, .w-reveal img', { scale: 1.16 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: '.worlds', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.foot-word', { xPercent: -8 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* sideways numbers (desktop) */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const track = $('#numstrack');
    const dist = () => track.scrollWidth - innerWidth;
    const tw = gsap.to(track, { x: () => dist(), ease: 'none', scrollTrigger: { trigger: '#nums', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true } });
    $$('.np img').forEach(im => gsap.fromTo(im, { rotate: -12, y: 60 }, { rotate: 8, y: -40, ease: 'none', scrollTrigger: { trigger: im.parentElement, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }));
    return () => tw.kill();
  });

  /* trip autoplay when visible */
  ScrollTrigger.create({ trigger: '.trip', start: 'top 70%', once: true, onEnter: () => ride() });
  ScrollTrigger.refresh();
}

/* ============ HERO season layer: snow in winter, warm drifting light in summer ============ */
const heroFx = (() => {
  const c = $('#herofx'), stage = $('.stage');
  if (!c || reduce) return { active() {}, burst() {} };
  const x = c.getContext('2d'); let W = 0, H = 0, on = false, raf = 0, parts = [], boost = 0;
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = c.width = c.offsetWidth * d; H = c.height = c.offsetHeight * d; };
  const n = () => mobile() ? 70 : 160;
  const spawn = (top) => {
    const w = root.dataset.season === 'winter', d = Math.min(devicePixelRatio, 2);
    return { x: Math.random() * W, y: top ? -10 : Math.random() * H, r: (w ? 1 + Math.random() * 2.6 : .8 + Math.random() * 1.8) * d,
      vy: (w ? .5 + Math.random() * 1.3 : -.08 - Math.random() * .25) * d, vx: (Math.random() - .5) * .4 * d, ph: Math.random() * 6.28, a: .35 + Math.random() * .6 };
  };
  const fill = () => { parts = Array.from({ length: n() }, () => spawn(false)); };
  function loop(t) {
    x.clearRect(0, 0, W, H);
    const w = root.dataset.season === 'winter', sp = 1 + boost; boost *= .96;
    x.fillStyle = w ? '#fff' : '#FFD9A0';
    for (const p of parts) {
      p.ph += .01; p.x += (p.vx + Math.sin(p.ph) * .3) * sp; p.y += p.vy * sp;
      if (p.y > H + 10 || p.y < -20 || p.x < -20 || p.x > W + 20) Object.assign(p, spawn(w), w ? {} : { y: H + 5 });
      x.globalAlpha = w ? p.a : p.a * (.5 + .5 * Math.sin(p.ph * 3));
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
    }
    raf = on ? requestAnimationFrame(loop) : 0;
  }
  size(); fill(); addEventListener('resize', size);
  listeners.push(() => { fill(); boost = 4; });
  return {
    active(v) {
      if (v === on) return; on = v;
      c.classList.toggle('on', v); stage.classList.toggle('top-fx', v);
      if (v && !raf) raf = requestAnimationFrame(loop);
    }
  };
})();
heroFx.active(true);

/* ============ TWO WORLDS: flashlight ============ */
const worlds = $('#worlds');
let wr = 0, wrT = 0, raf = 0;
function wloop() {
  wr += (wrT - wr) * 0.12;
  worlds.style.setProperty('--r', wr.toFixed(1) + 'px');
  if (Math.abs(wrT - wr) > .3) raf = requestAnimationFrame(wloop); else raf = 0;
}
const wset = t => { wrT = t; if (!raf) raf = requestAnimationFrame(wloop); };
function wpos(e) {
  const r = worlds.getBoundingClientRect();
  worlds.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  worlds.style.setProperty('--my', (e.clientY - r.top) + 'px');
}
const wfx = (() => {
  const c = $('#wfx'); if (!c || reduce || !fine) return { at() {} };
  const x = c.getContext('2d'); let W, H, items = [], raf = 0, last = 0;
  const size = () => { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; };
  size(); addEventListener('resize', size);
  const crack = (px, py) => {
    const segs = [], k = 5 + Math.random() * 4;
    for (let i = 0; i < k; i++) { let a = Math.random() * 6.283, X = px, Y = py; const path = [[X, Y]];
      for (let j = 0; j < 6; j++) { a += (Math.random() - .5) * .9; const l = 14 + Math.random() * 30; X += Math.cos(a) * l; Y += Math.sin(a) * l; path.push([X, Y]); }
      segs.push(path); }
    return { type: 'c', segs, t: 0 };
  };
  function loop() {
    x.clearRect(0, 0, W, H);
    items = items.filter(it => it.t < 1);
    for (const it of items) {
      it.t += it.type === 'r' ? .012 : .008;
      const fade = 1 - it.t;
      if (it.type === 'r') {
        for (let k = 0; k < 3; k++) { const rr = it.r0 + (it.t * 160) - k * 22; if (rr <= 0) continue;
          x.strokeStyle = `rgba(220,250,255,${fade * (.55 - k * .15)})`; x.lineWidth = 1.5;
          x.beginPath(); x.ellipse(it.x, it.y, rr, rr * .42, 0, 0, 6.283); x.stroke(); }
      } else {
        const grow = Math.min(1, it.t * 4);
        x.strokeStyle = `rgba(235,250,255,${fade * .85})`; x.lineWidth = 1.2; x.shadowColor = 'rgba(120,220,255,.8)'; x.shadowBlur = 6;
        for (const path of it.segs) { const m = Math.max(1, Math.floor(path.length * grow)); x.beginPath(); x.moveTo(...path[0]); for (let j = 1; j < m; j++) x.lineTo(...path[j]); x.stroke(); }
        x.shadowBlur = 0;
      }
    }
    raf = items.length ? requestAnimationFrame(loop) : 0;
  }
  return { at(px, py, strong) {
    const now = performance.now(); if (!strong && now - last < 160) return; last = now;
    const winter = root.dataset.season === 'winter';
    items.push(winter ? crack(px, py) : { type: 'r', x: px, y: py, r0: strong ? 20 : 6, t: 0 });
    if (items.length > 24) items.shift();
    if (!raf) raf = requestAnimationFrame(loop);
  } };
})();
worlds.addEventListener('pointermove', e => { const r = worlds.getBoundingClientRect(); if (wrT) wfx.at(e.clientX - r.left, e.clientY - r.top, false); });
worlds.addEventListener('pointerdown', e => { const r = worlds.getBoundingClientRect(); wfx.at(e.clientX - r.left, e.clientY - r.top, true); });
worlds.addEventListener('pointerenter', e => { wpos(e); wset(mobile() ? 120 : 200); });
worlds.addEventListener('pointermove', e => { wpos(e); if (e.pointerType !== 'mouse' && !wrT) wset(120); });
worlds.addEventListener('pointerleave', () => wset(0));
worlds.addEventListener('pointerdown', () => wset((mobile() ? 120 : 200) * 1.25));
worlds.addEventListener('click', e => {
  if (e.target.closest('a,button')) return;
  wset(0); setSeason(other(), e.clientX, e.clientY);
});
/* teaser: lens breathes once when the section enters */
if (hasGSAP && !reduce) ScrollTrigger.create({ trigger: worlds, start: 'top 55%', once: true, onEnter: () => {
  const r = worlds.getBoundingClientRect();
  worlds.style.setProperty('--mx', r.width * .38 + 'px'); worlds.style.setProperty('--my', r.height * .55 + 'px');
  wset(170); setTimeout(() => { if (wrT === 170) wset(0); }, 1600);
} });

/* ============ SECRETS game ============ */
const SECRETS = {
  hotel:  ['תמיד', 'המלון על החוף', 'ברגהוטל אושינן יושב ממש על שפת האגם. אחת המצלמות החיות של האגם מצלמת ממנו.'],
  peak:   ['תמיד', 'הקיר שמעל המים', 'מעל האגם מתנשא רכס הבלימליסאלפ, צוקים של יותר מאלף מטר שיורדים ישר למים.'],
  dam:    ['תמיד', 'נולד ממפולת', 'לפני אלפי שנים התמוטטו סלעים מהדולדנהורן וחסמו את העמק. מאחורי הסכר הטבעי הזה נאספו המים.'],
  boat:   ['קיץ', 'סירות משוטים', 'בקיץ שוכרים סירה וחותרים על הטורקיז. מאי עד אוקטובר, כשהאגם לא קפוא.'],
  inflow: ['קיץ', 'נכנס, לא יוצא', 'ארבעה נחלים מזינים את האגם, ואף אחד לא יוצא ממנו. המים מחלחלים דרך המפולת ויוצאים במעיינות למטה.'],
  hike:   ['קיץ', 'המסלול שמעל', 'מסלול הפנורמה דרך אוברבערגלי עולה מעל האגם. משם מצולמת התמונה שכולם מכירים.'],
  fish:   ['חורף', 'דיג קרח', 'מינואר עד אמצע מרץ, כשהקרח עבה מספיק, קודחים חור ודגים מתוך האגם הקפוא.'],
  icewalk:['חורף', 'הולכים על האגם', 'כשהקרח מאושר, נפתח מסלול Ice Walk על פני האגם. ב-21.12.2026 הוא עוד סגור, וצפוי בתחילת ינואר.'],
  trails: ['חורף', 'שבילים בשלג', 'שבילי החורף C, D ו-K מסומנים ופתוחים, מהרכבל ועד האגם.']
};
const found = new Set(JSON.parse(sessionStorage.getItem('oes-found') || '[]'));
const spots = $$('.spot'), fact = $('#fact'), badge = $('#badge');
function syncSpots() {
  const s = root.dataset.season;
  spots.forEach(b => {
    b.classList.toggle('off', b.dataset.s !== 'all' && b.dataset.s !== s);
    b.classList.toggle('found', found.has(b.dataset.k));
    b.tabIndex = b.classList.contains('off') ? -1 : 0;
  });
  const n = found.size;
  $('#found').textContent = n;
  $('#foundbar').style.width = (n / 9 * 100) + '%';
  const left = Object.keys(SECRETS).filter(k => !found.has(k));
  const otherLeft = left.filter(k => { const t = $(`.spot[data-k="${k}"]`).dataset.s; return t !== 'all' && t !== s; }).length;
  const hereLeft = left.length - otherLeft;
  $('#foundlbl').textContent = n === 0 ? 'עוד לא גיליתם כלום' : n === 9 ? 'גיליתם הכל!' : hereLeft === 0 ? `כאן סיימתם. עוד ${otherLeft} מחכים בעונה השנייה` : `עוד ${left.length} סודות`;
}
spots.forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.k, [tag, h, p] = SECRETS[k];
  found.add(k); sessionStorage.setItem('oes-found', JSON.stringify([...found]));
  spots.forEach(x => x.classList.toggle('active', x === b));
  $('#factk').textContent = 'סוד · ' + tag; $('#facth').textContent = h; $('#factp').textContent = p;
  fact.classList.remove('pop'); void fact.offsetWidth; fact.classList.add('pop');
  syncSpots();
  if (found.size === 9 && !badge.dataset.shown) { badge.dataset.shown = 1; setTimeout(() => { badge.classList.add('on'); badge.setAttribute('aria-hidden', 'false'); }, 900); }
}));
badge.addEventListener('click', () => badge.classList.remove('on'));
listeners.push(syncSpots);
syncSpots();

/* ============ LIVE WEATHER (Open-Meteo) ============ */
const ICON = (code, day, wind) => {
  if (wind >= 35) return 'wind';
  if (!day && code <= 2) return 'night';
  if (code <= 1) return 'sun';
  if (code <= 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return 'rain';
};
let snowy = false;
const SNOWY = ['sun', 'cloud', 'fog', 'night', 'wind'];
const icSrc = k => 'img/' + (snowy && SNOWY.includes(k) ? 'icw-' : 'ic-') + k + '.webp';
const DESC = c => c === 0 ? 'שמיים בהירים' : c <= 2 ? 'מעונן חלקית' : c === 3 ? 'מעונן' : c <= 48 ? 'ערפל' : c <= 67 ? 'גשם' : c <= 77 ? 'שלג' : c <= 82 ? 'ממטרים' : c <= 86 ? 'מטחי שלג' : 'סופת רעמים';
const DAYS = ['א\'', 'ב\'', 'ג\'', 'ד\'', 'ה\'', 'ו\'', 'ש\''];
const deg = v => { const r = Math.round(v); return (r < 0 ? '−' : '') + Math.abs(r) + '°'; };
const hm = d => d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
fetch('https://api.open-meteo.com/v1/forecast?latitude=46.4986&longitude=7.7275&elevation=1578&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,snow_depth,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunset&timezone=Europe%2FZurich&forecast_days=3')
  .then(r => r.json()).then(d => {
    const c = d.current;
    snowy = (c.snow_depth || 0) > 0.05 || (root.dataset.season === 'winter' && c.temperature_2m < 3);
    $('#wx-t').textContent = deg(c.temperature_2m);
    $('#wx-d').textContent = DESC(c.weather_code);
    $('#wx-time').textContent = 'עכשיו בשוויץ · ' + hm(new Date());
    $('#wx-feel').textContent = deg(c.apparent_temperature);
    $('#wx-wind').textContent = Math.round(c.wind_speed_10m);
    $('#wx-snow').textContent = c.snow_depth != null ? Math.round(c.snow_depth * 100) : '—';
    $('#wx-sun').textContent = d.daily.sunset[0].slice(11, 16);
    $('#wx-ic').src = icSrc(ICON(c.weather_code, c.is_day, c.wind_speed_10m));
    $('#wx-ic').alt = DESC(c.weather_code);
    $('#wx-days').innerHTML = d.daily.time.map((t, i) =>
      `<div><img src="${icSrc(ICON(d.daily.weather_code[i], 1, 0))}" alt="${DESC(d.daily.weather_code[i])}"><span>${i === 0 ? 'היום' : 'יום ' + DAYS[new Date(t + 'T12:00').getDay()]}</span><b>${deg(d.daily.temperature_2m_max[i])} / ${deg(d.daily.temperature_2m_min[i])}</b></div>`).join('');
    $('#herowx').innerHTML = `עכשיו באגם · <span class="ltr">${deg(c.temperature_2m)}</span> · ${DESC(c.weather_code)}`;
  }).catch(() => { $('#wx-d').textContent = 'אין חיבור למזג האוויר כרגע'; $('#wx-time').textContent = 'לא מחובר'; });

/* ============ TRAINS (transport.opendata.ch) ============ */
const KANDERSTEG = '8507475';
const depRows = $('#deprows'), cd = $('#countdown');
let origin = $('#origins [aria-checked="true"]'), conns = [], refreshT = 0;
const durMin = s => { const m = s.match(/(\d+)d(\d+):(\d+)/); return m ? (+m[1]) * 1440 + (+m[2]) * 60 + (+m[3]) : 0; };
const fmtDur = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
function flap(str) { return `<span class="flap">${[...str].map(c => `<i>${c}</i>`).join('')}</span>`; }
function lineTag(s) {
  const j = s.journey; if (!j) return '';
  const cat = j.category || ''; const num = (j.number || '').replace(/^0+/, '');
  const name = num && num.length <= 3 ? cat + num : cat;
  const cls = /^(RE|R|S)$/.test(cat) ? 're' : /^(B|BUS)$/.test(cat) ? 'b' : '';
  return `<span class="${cls}">${name}</span>`;
}
function render() {
  if (!conns.length) return;
  depRows.innerHTML = conns.slice(0, 4).map(c => {
    const dep = new Date(c.from.departure), arr = new Date(c.to.arrival);
    const delay = c.from.delay ? `<small style="color:var(--red)"> +${c.from.delay}′</small>` : '';
    const tr = c.transfers === 0 ? 'ישיר' : c.transfers === 1 ? 'החלפה אחת' : c.transfers + ' החלפות';
    return `<div class="dep-row"><span>${flap(hm(dep))}${delay}</span><span class="plat">${c.from.platform || '—'}</span><span class="lines">${c.sections.map(lineTag).join('')}</span><span class="dur">${fmtDur(durMin(c.duration))}<small>${tr}</small></span><span class="arr">${hm(arr)}</span></div>`;
  }).join('');
  $$('.flap i', depRows).forEach((i, k) => { i.classList.add('flip'); i.style.animationDelay = (k % 5) * 50 + 'ms'; });
  // route + legs from the first connection
  const c = conns[0];
  const via = c.sections.filter(s => s.journey).slice(1).map(s => s.departure.station.name);
  $('#st1t').textContent = via[0] ? heName(via[0]) : 'ישיר';
  $('#leg0t').textContent = fmtDur(durMin(c.duration));
  $('#leg0s').textContent = via.length ? 'החלפה ב' + via.map(heName).join(', ') : 'רכבת ישירה';
  const total = durMin(c.duration) + 13 + 8 + 28;
  $('#total').textContent = fmtDur(total);
}
const HE = { 'Bern': 'ברן', 'Spiez': 'שפיץ', 'Brig': 'בריג', 'Visp': 'ויספ', 'Thun': 'טון', 'Frutigen': 'פרוטיגן', 'Interlaken Ost': 'אינטרלקן', 'Zürich HB': 'ציריך', 'Olten': 'אולטן', 'Lausanne': 'לוזאן' };
const heName = n => HE[n] || n;
function tick() {
  const now = Date.now();
  conns = conns.filter(c => new Date(c.from.departure).getTime() + (c.from.delay || 0) * 60000 > now - 30000);
  if (!conns.length) { cd.textContent = '--:--'; return; }
  const ms = new Date(conns[0].from.departure).getTime() + (conns[0].from.delay || 0) * 60000 - now;
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  cd.textContent = h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
setInterval(tick, 1000);
async function fetchTrains() {
  const id = origin.dataset.id, name = origin.textContent.trim();
  $('#dep-route').textContent = `${origin.dataset.g.toUpperCase()} → KANDERSTEG`;
  $('#st0t').textContent = name.replace(' HB', '');
  $('#gmaps').href = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin.dataset.g + ' station')}&destination=Oeschinensee&travelmode=transit`;
  if (!conns.length) depRows.innerHTML = '<div class="dep-row skel"><span></span><span></span><span></span><span></span><span></span></div>'.repeat(3);
  try {
    const r = await fetch(`https://transport.opendata.ch/v1/connections?from=${id}&to=${KANDERSTEG}&limit=4`);
    const d = await r.json();
    conns = d.connections || [];
    if (!conns.length) throw 0;
    render(); tick();
    $('#dep-src').textContent = 'transport.opendata.ch · SBB timetable · ' + hm(new Date());
  } catch (e) {
    conns = [];
    depRows.innerHTML = `<p class="dep-err">אין חיבור ללוח הזמנים כרגע. ב-21.12.2026 בדקנו: מציריך כ-2:09 שעות עם החלפה בברן, רכבת כל שעה. <a href="https://www.sbb.ch/" target="_blank" rel="noopener">לוח הזמנים ב-SBB</a></p>`;
  }
  clearTimeout(refreshT); refreshT = setTimeout(fetchTrains, 60000);
}
$$('#origins button').forEach(b => b.addEventListener('click', () => {
  if (b === origin) return;
  origin.setAttribute('aria-checked', 'false'); b.setAttribute('aria-checked', 'true'); origin = b;
  conns = []; fetchTrains(); ride();
}));
// arrow-key support for the radiogroup
$('#origins').addEventListener('keydown', e => {
  const list = $$('#origins button'), i = list.indexOf(document.activeElement);
  if (i < 0) return;
  const n = e.key === 'ArrowLeft' ? i + 1 : e.key === 'ArrowRight' ? i - 1 : -9;
  if (n === -9) return; e.preventDefault();
  const t = list[(n + list.length) % list.length]; t.focus(); t.click();
});
fetchTrains();

/* ============ JOURNEY animation ============ */
const route = $('#route'), rpath = $('#rpath'), rdone = $('#rdone');
const train = $('#rtrain'), gond = $('#rgond');
const L = rpath.getTotalLength();
rdone.style.strokeDasharray = L; rdone.style.strokeDashoffset = L;
const stationAt = (x, y) => { let best = 0, bd = 1e9; for (let l = 0; l <= L; l += 2) { const p = rpath.getPointAtLength(l); const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = l; } } return best; };
const Ls = [0, stationAt(560, 240), stationAt(410, 232), stationAt(300, 90), L];
const legs = $$('#legs li'), sts = [0, 1, 2, 3, 4].map(i => $('#st' + i));
let walker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
walker.setAttribute('r', 9); walker.setAttribute('fill', 'var(--red)'); walker.setAttribute('opacity', 0); route.appendChild(walker);
function place(l) {
  const p = rpath.getPointAtLength(l);
  train.setAttribute('transform', `translate(${p.x},${p.y})`);
  gond.setAttribute('transform', `translate(${p.x},${p.y})`);
  walker.setAttribute('cx', p.x); walker.setAttribute('cy', p.y);
  rdone.style.strokeDashoffset = L - l;
  sts.forEach((s, i) => s.classList.toggle('on', l >= Ls[i] - 1));
  const leg = l < Ls[2] ? 0 : l < Ls[2] + 40 ? 1 : l < Ls[3] ? 2 : 3;
  legs.forEach((li, i) => li.classList.toggle('on', i === leg && l > 0));
  train.setAttribute('opacity', l < Ls[2] + 10 ? 1 : 0);
  gond.setAttribute('opacity', l >= Ls[2] + 10 && l < Ls[3] ? 1 : 0);
  walker.setAttribute('opacity', l >= Ls[3] ? 1 : 0);
}
place(0);
let rideTw = null;
function ride() {
  if (!hasGSAP || reduce) { place(L); route.classList.add('played'); return; }
  rideTw?.kill();
  const o = { l: 0 };
  route.classList.remove('played');
  rideTw = gsap.timeline({ onComplete: () => route.classList.add('played') })
    .to(o, { l: Ls[2], duration: 2.6, ease: 'power2.inOut', onUpdate: () => place(o.l) })
    .to(o, { l: Ls[2] + 40, duration: .7, ease: 'none', onUpdate: () => place(o.l) })
    .to(o, { l: Ls[3], duration: 1.6, ease: 'power1.inOut', onUpdate: () => place(o.l) })
    .to(o, { l: L, duration: 1.4, ease: 'power2.out', onUpdate: () => place(o.l) });
}
$('#ride').addEventListener('click', ride);
if (!hasGSAP) place(L);

/* go */
boot();
})();
