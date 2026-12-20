{
// Always show the newest release: compare this build with version.json (never cached) and reload onto a fresh URL if a newer one exists.
const $v = () => document.getElementById('ver');
const BUILD = (document.currentScript && new URL(document.currentScript.src).searchParams.get('v')) || '';
const checkVersion = () => { if (!BUILD || location.protocol === 'file:') return; fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (!j || !j.v || j.v === BUILD || sessionStorage.getItem('tried-v') === j.v) return; sessionStorage.setItem('tried-v', j.v); const q = new URLSearchParams(location.search); q.set('v', j.v); location.replace(location.pathname + '?' + q + location.hash); }).catch(() => {}); };
if (BUILD.length === 12 && $v()) { const d = new Date(Date.UTC(+BUILD.slice(0, 4), BUILD.slice(4, 6) - 1, +BUILD.slice(6, 8), +BUILD.slice(8, 10), +BUILD.slice(10))); $v().textContent = 'Site version ' + d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
checkVersion(); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
const S = window.SITE, W = S.works, N = W.length;
const $ = id => document.getElementById(id);
const body = document.body, room = $('room'), wall = $('wall'), track = $('track'), stage = $('stage');

// wall tile geometry (img/wall.jpg is 2079 × 941; spotlights sit at these fractions of its width; floor starts at y 836)
const FRAME = 0.015; // wood frame width, as a share of the painting's shorter side
const TILE_AR = 2079 / 941, LIGHTS = [192 / 1155, 582 / 1155, 962 / 1155], FLOOR = 836 / 941;

const fmt = n => (S.currency === 'EUR' ? '€' : S.currency + ' ') + Math.round(n).toLocaleString('sv-SE').replace(/\u00a0/g, ' ');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let vw, vh, Tw, loop, gap, pos = [], x = 0, target = 0;
let lastInput = -1e9, snapped = true, touched = false, dragging = false, state = 'walk', cur = -1, focusAsap = false;

// ---------- build the wall ----------
track.innerHTML = W.map((w, k) => w.decor ? `
  <div class="piece decor" data-k="${k}"><img class="ped" src="img/${esc(w.decor)}.webp" alt="" draggable="false">${w.music ? `
    <button class="tapzone" type="button" aria-label="Play music"></button>
    <div class="tap"><span class="tap-t">Tap</span><span class="tap-now"><span class="tap-name"></span><button class="tap-stop" type="button">Stop</button></span></div>` : ''}</div>` : w.sign ? `
  <div class="piece soon sign" data-k="${k}">
    <div class="pool"></div>
    <div class="frame"><img src="${esc(w.img)}" alt="Alva Rosenqvist, signature" draggable="false"><div class="sign-card"><p class="follow">Follow</p><div class="socials"><a href="https://www.instagram.com/alvarosenqvist.art/" target="_blank" rel="noopener">Instagram</a>${S.tiktok ? `<a href="${esc(S.tiktok)}" target="_blank" rel="noopener">TikTok</a>` : ''}</div></div></div>
  </div>` : w.soon ? `
  <div class="piece soon" data-k="${k}">
    <div class="pool"></div>
    <div class="frame"><img src="${esc(w.img)}" alt="" draggable="false"><div class="soon-card"><p>Coming Soon</p><button class="btn notify" type="button">Notify me</button></div></div>
  </div>` : `
  <div class="piece" data-k="${k}">
    <div class="pool"></div>
    <button class="frame" aria-label="${esc(w.title)}, ${esc(w.year)}"><img src="${esc(w.img)}" alt="${esc(w.title)}" draggable="false"></button>
    ${w.status === 'sold' ? '<span class="dot" title="Sold"></span>' : ''}
  </div>`).join('');
const pieces = [...track.children];

const still = k => W[k].soon || W[k].decor || W[k].sign;   // spots on the wall with no close-up
pieces.forEach((p, k) => {
  if (W[k].decor) return;
  p.querySelector('img').addEventListener('load', layout);
  if (W[k].sign) {
    p.querySelectorAll('.socials a').forEach(a => a.addEventListener('click', e => { if (moved > 6) e.preventDefault(); }));
    return;
  }
  if (W[k].soon) {
    p.querySelector('.notify').addEventListener('click', () => { if (moved <= 6) notifyMe(); });
    return;
  }
  p.querySelector('.frame').addEventListener('click', e => {
    if (moved > 6) return;
    if (state === 'focus') return unfocus();
    goTo(k, true);
  });
});


// one bench on the whole wall, in front of Saudade
const BENCH_AT = [[0]];
$('benches').innerHTML = BENCH_AT.map(() => '<div class="bench"><img src="img/bench.webp" alt="" draggable="false"></div>').join('');
let benchHalf = 0, overBench = null, away = false, hintAway = null, resting = null;
const hintEl = document.getElementById('hint');
const benchEls = [...$('benches').children];

function aspect(k) {
  const im = pieces[k].querySelector('img');
  return im.naturalWidth ? im.naturalWidth / im.naturalHeight : 0.78;
}

function layout() {
  const oldTw = Tw;
  vw = innerWidth; vh = Math.max(innerHeight, $('lvh').offsetHeight);
  Tw = vh * TILE_AR;
  loop = Math.ceil(N / 3) * Tw;
  gap = Tw / 3;
  const wid = W.map(() => 0); // width of each spot on the wall, to space them evenly
  if (oldTw) { x *= Tw / oldTw; target *= Tw / oldTw; }
  const fy = FLOOR * vh;
  document.documentElement.style.setProperty('--fy', fy + 'px');
  const mat = 0; // bare canvas, no mount
  document.documentElement.style.setProperty('--mat', mat + 'px');
  const maxH = vh * (vw <= 760 ? 0.44 : vh < 500 ? 0.46 : 0.38), maxW = Math.min(gap * 0.5, vw * 0.8);
  // hang every work at true relative scale, using the "W × H cm" in data.js; the largest one fills the space
  const cm = W.map(w => { if (w.decor || w.sign) return null; const m = /([\d.,]+)\s*[×x]\s*([\d.,]+)/.exec(w.size || ''); return m ? [parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.'))] : null; });
  // the smallest work sets the scale: on phones it fills most of the width; anything that would then be too big is held to the space
  const sH = vh * (vw <= 760 ? 0.56 : 0.56), sW = Math.min(gap * 0.86, vw * 0.92);
  const smallest = Math.min(...cm.filter(Boolean).map(([cw, ch]) => Math.max(cw, ch)));
  const ppc = (vw <= 760 ? vw * 0.78 : vh * 0.56) / smallest;
  let low = 0; // lowest painting edge, to keep the phone scroll hint clear of every frame
  pieces.forEach((p, k) => {
    if (W[k].decor) return;
    const a = aspect(k);
    let h = maxH * (W[k].sign ? 0.72 : 1), w = h * a;   // the signature isn't a work: it doesn't set the scale
    if (cm[k] && isFinite(ppc)) { const ar = cm[k][0] * cm[k][1] * ppc * ppc; w = Math.sqrt(ar * a); h = w / a; // true size, but the photo's own shape so nothing is cropped
      const s = Math.min(1, sW / w, sH / h); w *= s; h *= s; }
    else if (w > maxW) { w = maxW; h = w / a; }
    const cy = vh * (vw <= 760 ? 0.43 : 0.41);
    const f = p.querySelector('.frame');
    const fw = W[k].frame ? Math.max(2, Math.round(Math.min(w, h) * FRAME)) : 0;
    f.classList.toggle('wood', !!W[k].frame); f.style.setProperty('--fw', fw + 'px');
    low = Math.max(low, cy + h / 2 + mat + fw);
    wid[k] = w + 2 * (mat + fw);
    Object.assign(f.style, { width: w + 2 * (mat + fw) + 'px', height: h + 2 * (mat + fw) + 'px', padding: fw + 'px', top: cy + 'px', left: 0 });
    Object.assign(p.querySelector('.pool').style, { width: w * 1.9 + 'px', height: vh * 0.09 + 'px', top: fy + vh * 0.05 + 'px', left: 0 });
    const d = p.querySelector('.dot');
    if (d) Object.assign(d.style, { left: w / 2 + mat + fw + 12 + 'px', top: cy + h / 2 + mat + fw - 9 + 'px' });
  });
  // bench: from a 941px-tall photo; crop starts at y 640, feet at y 897, seat 770px wide; shrink on narrow screens
  const k941 = vh / 941, bs = Math.min(0.9, vw * 0.94 / (770 * k941)), foot = 897 * k941;
  // flowers on a plinth (cut from a 941px-tall photo: crop 270×516 from y 425, base at y 887)
  const ps = Math.min(1, bs * 1.4);
  // each stand is a 270px-wide cutout; FOOT is the row of its base in the cutout
  const FOOT = { 'calla-stand': 547, 'cream-stand-4': 462, 'record-stand': 364 };
  // visible left and right edge (flowers included) of each 270px-wide stand cutout, to centre it
  const SPAN = { 'calla-stand': [20, 242], 'cream-stand-4': [63, 187], 'record-stand': [16, 250] };
  pieces.forEach((p, k) => { if (!W[k].decor) return; const [l, r] = SPAN[W[k].decor] || [0, 270];
    p.querySelector('img').style.marginLeft = (135 - (l + r) / 2) * k941 * ps + 'px'; });
  // canvases hang with the same stretch of bare wall between every pair; a flower stand is decor,
  // so it takes no space of its own and stands in the middle of the gap it is listed in
  const G = gap * 0.42;
  const first = W.findIndex(w => !w.decor), start = LIGHTS[0] * Tw - wid[first] / 2;
  let edge = start, extra = 0; pos = [];
  W.forEach((w, k) => {
    if (w.decor) {
      // the record player gets a wider gap of its own so it stands clear of the bench
      if (w.music) { const half = 117 * k941 * ps, m = vh * 0.035, b = BENCH_AT.find(ks => ks.includes(k - 1));
        const need = b ? pos[k - 1] + 920 * k941 * bs / 2 + m + half - edge : 0;
        extra = Math.max(0, 2 * Math.max(need, half + m) - G); pos[k] = edge + (G + extra) / 2; return; }
      pos[k] = edge + G / 2; return;
    }
    if (k > first) { edge += G + extra; extra = 0; }
    pos[k] = edge + wid[k] / 2; edge += wid[k];
  });
  loop = edge + G - start;
  pieces.forEach((p, k) => { if (W[k].decor) Object.assign(p.querySelector('img').style, { width: 270 * k941 * ps + 'px', top: 887 * k941 - (FOOT[W[k].decor] || 547) * k941 * ps + 'px' }); });
  // the record player: a tap area over the player and its plinth, and the Tap label just above the lid
  pieces.forEach((p, k) => { if (!W[k].music) return;
    const u = k941 * ps, top = 887 * k941 - FOOT[W[k].decor] * u, ml = (135 - (16 + 250) / 2) * u;
    const lid = 10;   // row of the top of the lid in the cutout
    Object.assign(p.querySelector('.tapzone').style, { left: ml + (16 - 135) * u + 'px', width: 234 * u + 'px', top: top + lid * u + 'px', height: (366 - lid) * u + 'px' });
    Object.assign(p.querySelector('.tap').style, { left: ml + 'px', top: top + (lid - 4) * u + 'px' }); });
  benchEls.forEach(el => Object.assign(el.querySelector('img').style, { width: 920 * k941 * bs + 'px', top: foot - 257 * k941 * bs + 'px', left: 0 }));
  // on phones the scroll hint sits low on the wall, just above the floor line
  document.documentElement.style.setProperty('--hy', vw <= 760 ? fy - vh * 0.022 + 'px' : '');
  // ...but when the bench is in view it steps up to sit just above it
  document.documentElement.style.setProperty('--hlift', vw <= 760 ? (foot - 300 * k941 * bs - 4) - (fy - vh * 0.022) + 'px' : '0px');
  benchHalf = 920 * k941 * bs / 2;
  draw(true);
}

function wrap(d) { return ((d % loop) + loop * 1.5) % loop - loop / 2; }

let lastDrawn = null;
function draw(force) {
  if (!force && lastDrawn === x) return;
  lastDrawn = x;
  wall.style.backgroundPosition = `${(((vw / 2 - x) % Tw) + Tw) % Tw}px 0`;
  pieces.forEach((p, k) => {
    const sx = vw / 2 + wrap(pos[k] - x);
    p.style.transform = `translate3d(${sx.toFixed(1)}px,0,0)`;
    if (W[k].music) away = vw <= 760 && Math.abs(sx - vw / 2) < vw * 0.45;
  });
  const rest = state === 'walk' && snapped && !dragging && Math.abs(target - x) < 1.5 && performance.now() - lastInput > 600;
  if (rest !== resting) { resting = rest; body.classList.toggle('rest', rest); }
  if (away !== hintAway) { hintAway = away; hintEl.classList.toggle('away', away); }   // phones: the hint would cover the record player
  let over = false;
  benchEls.forEach((el, i) => {
    const ks = BENCH_AT[i], at = ks.reduce((t, k) => t + pos[k], 0) / ks.length;
    const sx = vw / 2 + wrap(at - x);
    el.style.transform = `translate3d(${sx.toFixed(1)}px,0,0)`;
    over = over || Math.abs(sx - vw / 2) < benchHalf + 140;
  });
  if (over !== overBench) { overBench = over; hintEl.classList.toggle('lift', over); } // only touch the DOM when it changes
}

// nearest work to a world position: its index and its world x near that position
function nearest(tx) {
  let best = { k: 0, wx: 0, d: Infinity };
  pos.forEach((p, k) => {
    if (W[k].decor) return;
    const wx = p + Math.round((tx - p) / loop) * loop, d = Math.abs(wx - tx);
    if (d < best.d) best = { k, wx, d };
  });
  return best;
}

function goTo(k, andFocus) {
  if (state !== 'walk') return;
  target = pos[k] + Math.round((target - pos[k]) / loop) * loop;
  snapped = true; touched = true; focusAsap = !!andFocus; lastInput = performance.now() - (andFocus ? 2000 : 0);
}
function step(dir) {
  if (state === 'focus') unfocus();
  const n = nearest(target);
  let k = (n.k + dir + N) % N;
  while (W[k].decor) k = (k + dir + N) % N;
  target = pos[k] + Math.round((n.wx + dir * gap - pos[k]) / loop) * loop;
  snapped = true; touched = true; focusAsap = false; lastInput = performance.now();
}

// ---------- motion loop ----------
let prevT = performance.now();
function tick(t) {
  const dt = Math.min(64, t - prevT); prevT = t;
  if (state === 'walk') {
    if (dragging) {
      x = target; // touch: the wall follows the finger exactly
    } else if (Math.abs(coast) > 0.02) {
      // touch release: glide on with momentum that slowly dies away
      target += coast * dt; x = target;
      coast *= Math.pow(0.955, dt / 16.7);
      lastInput = t; snapped = false;
    } else {
      coast = 0;
      const rate = reduced ? 0.35 : (snapped ? 0.032 : 0.06);
      const ease = 1 - Math.pow(1 - rate, dt / 16.7);
      x += (target - x) * ease;
      if (Math.abs(target - x) < 0.05) x = target;
    }
    // only settle onto a painting when the visitor stopped close to one, as a gentle glide
    if (!dragging && !coast && !snapped && t - lastInput > 450 && Math.abs(target - x) < 1 && nearest(target).d < gap * 0.22) { target = nearest(target).wx; snapped = true; }
    if (touched && snapped && !dragging && Math.abs(target - x) < 0.8 && (focusAsap || t - lastInput > 1100) && !body.classList.contains('panel')) {
      focusAsap = false; touched = false; if (!still(nearest(x).k)) focus(nearest(x).k);
    }
  }
  draw();
  requestAnimationFrame(tick);
}

function input(delta) {
  if (body.classList.contains('panel') || body.classList.contains('menu')) return;
  if (state === 'focus') { if (Math.abs(delta) < 3) return; unfocus(); }
  target += delta; lastInput = performance.now(); snapped = false; touched = true; focusAsap = false;
}

addEventListener('wheel', e => {
  if (body.classList.contains('panel')) return;
  if (state === 'focus' && vw <= 760 && info.contains(e.target)) return; // let the close-up details scroll
  e.preventDefault();
  const m = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? vh : 1;
  input((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * m * 0.9);
}, { passive: false });

let px, py, vel = 0, lt = 0, moved = 0, coast = 0;
room.addEventListener('pointerdown', e => {
  if (e.button) return;
  dragging = true; px = e.clientX; py = e.clientY; vel = 0; moved = 0; coast = 0; lt = performance.now();
});
addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
  const d = -(Math.abs(dx) > Math.abs(dy) ? dx : dy) * 1.1;
  moved += Math.abs(d);
  const now = performance.now();
  if (moved > 6) { input(d); vel = vel * 0.7 + 0.3 * (d / Math.max(8, now - lt)); }
  lt = now;
});
addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  if (performance.now() - lt > 90) vel = 0; // finger rested before lifting: no glide
  if (moved > 6 && state === 'walk') { coast = Math.max(-3, Math.min(3, vel)); lastInput = performance.now(); snapped = false; }
});
addEventListener('pointercancel', () => { dragging = false; });

addEventListener('keydown', e => {
  if (e.key === 'Escape' && body.classList.contains('menu')) { setMenu(false); return; }
  if (e.key === 'Escape') { if (body.classList.contains('panel')) closePanels(); else closeFocus(); return; }
  if (body.classList.contains('panel') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); step(1); }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
  if (e.key === 'Enter' && state === 'walk' && e.target === body) goTo(nearest(x).k, true);
});

// ---------- focus: the work comes forward ----------
const statusLabel = { available: 'Available', reserved: 'Reserved', sold: 'Sold' };
function rectOf(k) { return pieces[k].querySelector('.frame').getBoundingClientRect(); }
function stageTarget(a, k) {
  const mat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mat'));
  const mobile = vw <= 760;
  // on narrow screens the work sits in the space between the header and the info text
  if (mobile) {
    Object.assign($('info').style, { left: '', right: '', width: '' });
    // phones: the painting as large as the width allows, near the top; the details start below it and scroll
    let w = vw * 0.9, h = w / a;
    const mh = innerHeight * 0.61; if (h > mh) { h = mh; w = h * a; }
    const fw = W[k].frame ? Math.min(w, h) * FRAME : 0, m = mat + fw, top = 76;
    $('info').style.setProperty('--info-top', top + h + 2 * m + 28 + 'px');
    return { left: vw / 2 - w / 2 - m, top, width: w + 2 * m, height: h + 2 * m, fw };
  }
  // computers: painting and details form one centred group with a fixed gap, whatever the screen width
  const cy = vh / 2, iw = Math.min(400, vw * 0.34), gapX = Math.min(96, Math.max(40, vw * 0.05));
  let h = vh * (vh < 500 ? 0.78 : 0.72), w = h * a;
  const mw = Math.min(vw * 0.5, vw - iw - gapX - 2 * Math.max(24, vw * 0.05));
  if (w > mw) { w = mw; h = w / a; }
  const fw = W[k].frame ? Math.min(w, h) * FRAME : 0, m = mat + fw;
  const left = (vw - (w + 2 * m + gapX + iw)) / 2;
  Object.assign($('info').style, { left: left + w + 2 * m + gapX + 'px', right: 'auto', width: iw + 'px' });
  return { left, top: cy - h / 2 - m, width: w + 2 * m, height: h + 2 * m, fw };
}
function place(from, to) {
  return `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`;
}

// browser bar colour on phones
const themeMeta = document.querySelector('meta[name=theme-color]'), THEME = themeMeta ? themeMeta.content : '';
function theme(c) { if (themeMeta) themeMeta.content = c; edges(); }
// iPhone Safari (iOS 26) tints its bars from fixed strips at the screen edges, but only re-reads them
// when such an element appears, so swap in fresh strips now and again once the fades have finished
let edgeT = 0;
function edges() {
  const swap = () => ['edge-top'].forEach(id => { const e = $(id); if (e) e.replaceWith(e.cloneNode(false)); });
  swap(); clearTimeout(edgeT); edgeT = setTimeout(swap, 1300);
}

function focus(k) {
  if (state !== 'walk' || still(k)) return;
  state = 'focus';
  fillInfo(k);
  const w = W[k], from = rectOf(k), to = stageTarget(aspect(k), k);
  stage.classList.toggle('wood', !!w.frame); stage.style.padding = to.fw + 'px';
  stage.src = w.img; stage.alt = w.title; stage.dataset.k = k;
  Object.assign(stage.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px', transition: 'none', transform: place(from, to) });
  stage.classList.add('on');
  pieces[k].classList.add('away');
  stage.getBoundingClientRect();
  stage.style.transition = `transform ${reduced ? 0.01 : 2.2}s cubic-bezier(.25,.6,.15,1)`;
  stage.style.transform = 'none';
  body.classList.add('focus');
  theme('#000000');
  // phones: when the flight ends, hand over to a copy inside the scrolling details so it moves with the finger
  const art = $('info-art');
  if (vw <= 760) {
    art.src = w.img; art.classList.toggle('wood', !!w.frame);
    Object.assign(art.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px', padding: to.fw + 'px' });
    clearTimeout(artT); artT = setTimeout(() => { if (state === 'focus') body.classList.add('art-in'); }, reduced ? 20 : 2250);
  }
}
let artT = 0;

$('x-btn').addEventListener('click', e => { e.stopPropagation(); unfocus(); });
function unfocus() {
  if (state !== 'focus') return;
  state = 'leaving';
  const k = +stage.dataset.k, to = stageTarget(aspect(k), k);
  // keep where the details were scrolled to, then fly back from there
  const st = info.scrollTop; to.top -= st; stage.style.translate = ''; stage.style.top = to.top + 'px';
  clearTimeout(artT); body.classList.remove('art-in');
  body.classList.add('leaving');
  body.classList.remove('focus');
  theme(THEME);
  stage.style.transition = `transform ${reduced ? 0.01 : 0.75}s cubic-bezier(.4,0,.2,1)`;
  stage.style.transform = place(rectOf(k), to);
  setTimeout(() => {
    stage.classList.remove('on'); pieces[k].classList.remove('away');
    body.classList.remove('leaving'); state = 'walk'; lastInput = performance.now(); info.scrollTop = 0;
  }, reduced ? 20 : 760);
}
// clicking beside the work (or Esc) leaves you on the wall; click a work to bring it forward again
function closeFocus() { touched = false; focusAsap = false; unfocus(); }
$('dim').addEventListener('click', closeFocus);
stage.addEventListener('click', closeFocus);
// phones: the details panel covers the screen; scrolling it carries the painting up with it, tapping its empty space closes
const info = $('info');
info.addEventListener('scroll', () => { if (state === 'focus') stage.style.translate = `0 ${-info.scrollTop}px`; });
info.addEventListener('click', e => { if (e.target === info) closeFocus(); });

function fillInfo(k) {
  const w = W[k], buyable = w.status === 'available' && !!w.price;
  $('i-year').textContent = w.year;
  $('i-title').textContent = w.title;
  $('i-spec').textContent = `${w.medium} · ${w.size}`;
  $('i-text').textContent = w.text;
  $('i-price').textContent = w.status === 'sold' ? '' : w.price ? fmt(w.price) : 'Price on request';
  const st = $('i-status'); st.textContent = statusLabel[w.status] || ''; st.className = w.status;
  $('i-buy').hidden = !buyable;
  $('i-buy').textContent = inCart(w.id) ? 'In your cart · View' : 'Add to cart';
  $('i-ask').hidden = buyable;
  $('i-ask').textContent = w.status === 'available' ? 'Enquire' : w.status === 'sold' ? 'Ask about similar works' : 'Join the waiting list';
  $('info').querySelector('.coa').hidden = !buyable;
}

// ---------- cart ----------
const CART_KEY = 'ar-cart';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { cart = []; }
const byId = id => W.find(w => w.id === id);
cart = cart.filter(id => { const w = byId(id); return w && w.status === 'available' && w.price; });
const inCart = id => cart.includes(id);
function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} renderCart(); }
function renderCart() {
  $('cart-n').textContent = cart.length;
  $('cart-btn').classList.toggle('empty', !cart.length);
  $('cart-btn').setAttribute('aria-label', `Your selection, ${cart.length} ${cart.length === 1 ? 'work' : 'works'}`);
  $('cart-empty').hidden = !!cart.length; $('cart-foot').hidden = !cart.length;
  $('cart-list').innerHTML = cart.map(id => { const w = byId(id); return `<li>
    <img src="${esc(w.img)}" alt="">
    <div><h3>${esc(w.title)}</h3><p class="spec">${esc(w.year)} · ${esc(w.medium)} · ${esc(w.size)}</p><button class="rm" data-id="${esc(w.id)}">Remove</button></div>
    <span class="pr">${fmt(w.price)}</span></li>`; }).join('');
  $('cart-sub').textContent = fmt(cart.reduce((t, id) => t + byId(id).price, 0));
  $('cart-list').querySelectorAll('.rm').forEach(b => b.onclick = () => { cart = cart.filter(id => id !== b.dataset.id); saveCart(); });
}

// ---------- panels ----------
const panels = { about: $('p-about'), contact: $('p-contact'), buy: $('p-buy'), notify: $('p-notify'), cart: $('p-cart') };
let closeT = 0;
// mirror the page state onto <html> (cheaper than a :has() rule, which restyles the whole page)
new MutationObserver(() => { const h = document.documentElement.classList; h.toggle('is-focus', body.classList.contains('focus')); h.toggle('is-panel', body.classList.contains('panel')); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
let fullT;
function openPanel(name) {
  clearTimeout(closeT);
  Object.entries(panels).forEach(([n, p]) => { p.hidden = n !== name; });
  body.classList.add('panel');
  clearTimeout(fullT); fullT = setTimeout(() => document.documentElement.classList.add('panel-full'), reduced ? 0 : 520);
  panels[name].scrollTop = 0;
  if (name === 'about' || name === 'contact') history.replaceState(null, '', '#' + name);
  setTimeout(() => panels[name].querySelector('.close').focus({ preventScroll: true }), 50);
}
function closePanels() {
  // fade the open panel out, then hide it
  clearTimeout(fullT); document.documentElement.classList.remove('panel-full');
  const open = Object.values(panels).filter(p => !p.hidden);
  open.forEach(p => { p.hidden = true; });   // CSS fades it out
  clearTimeout(closeT);
  closeT = setTimeout(() => body.classList.remove('panel'), open.length && !reduced ? 420 : 0);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanels);
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const g = a.dataset.go;
  if (g === 'gallery') { closePanels(); unfocus(); } else { if (g === 'cart') renderCart(); openPanel(g); }
}));

// ---------- record player music (Alva's songs, from Epidemic Sound) ----------
{
  const TRACKS = [['Sorry', 'music/sorry.mp3'], ['Origins', 'music/origins.mp3'], ['Etaga', 'music/etaga.mp3']];
  const k = W.findIndex(w => w.music), p = pieces[k];
  if (p) {
    const audio = new Audio(); audio.preload = 'none';
    let idx = -1, fadeT;
    const tapT = p.querySelector('.tap-t'), name = p.querySelector('.tap-name');
    const ramp = (to, ms, done) => { cancelAnimationFrame(fadeT); const from = audio.volume, t0 = performance.now();
      const f = t => { const a = Math.min(1, (t - t0) / ms); audio.volume = from + (to - from) * a; if (a < 1) fadeT = requestAnimationFrame(f); else if (done) done(); }; fadeT = requestAnimationFrame(f); };
    const play = i => { idx = (i + TRACKS.length) % TRACKS.length; audio.src = TRACKS[idx][1] + '?v=1'; audio.volume = 0;
      audio.play().then(() => ramp(0.8, 900)).catch(() => {});
      p.classList.add('playing'); tapT.textContent = 'Tap to change'; name.textContent = '\u266A ' + TRACKS[idx][0]; };
    const stop = () => { p.classList.remove('playing'); tapT.textContent = 'Tap'; ramp(0, 500, () => audio.pause()); };
    const next = () => ramp(0, 350, () => play(idx + 1));
    p.querySelector('.tapzone').addEventListener('click', e => { e.stopPropagation(); if (moved > 6 || state === 'focus') return;
      if (!p.classList.contains('playing')) play(idx < 0 ? 0 : idx + 1); else next(); });
    p.querySelector('.tap-stop').addEventListener('click', e => { e.stopPropagation(); if (moved <= 6) stop(); });
    audio.addEventListener('ended', () => { if (p.classList.contains('playing')) play(idx + 1); });
  }
}
// phone menu
const menuBtn = $('menu-btn');
function setMenu(open) { body.classList.toggle('menu', open); menuBtn.setAttribute('aria-expanded', open); }
menuBtn.addEventListener('click', () => setMenu(!body.classList.contains('menu')));
document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));

function route() { const h = location.hash.slice(1); if (h === 'about' || h === 'contact') openPanel(h); }
addEventListener('hashchange', route);

$('i-ask').onclick = () => {
  const w = W[+stage.dataset.k];
  $('c-topic').value = 'A specific work';
  $('c-msg').value = `I'm interested in "${w.title}" (${w.year}).\n\n`;
  openPanel('contact');
};

// "Coming soon" spots: ask to hear about new works
function notifyMe() { $('n-note').textContent = ''; openPanel('notify'); }
$('nform').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('button'), note = $('n-note');
  btn.disabled = true; note.textContent = 'Sending…';
  try {
    const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    f.reset(); note.textContent = "Thank you. You'll hear from Alva when new works arrive.";
  } catch (err) {
    note.textContent = 'Something went wrong. Please try again in a moment.';
  } finally { btn.disabled = false; }
});

$('cform').addEventListener('submit', e => {
  e.preventDefault();
  const subj = `${$('c-topic').value} – from ${$('c-name').value}`;
  const msg = `${$('c-msg').value}\n\n${$('c-name').value}\n${$('c-email').value}`;
  $('c-note').textContent = `Your email app should open with this message ready to send. If it doesn't, write to ${S.email}.`;
  location.href = `mailto:${S.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(msg)}`;
});
document.querySelectorAll('.addr').forEach(el => el.textContent = S.email);

// ---------- acquisition ----------
let bstep = 0;
$('i-buy').onclick = () => {
  const w = W[+stage.dataset.k];
  if (!w || !w.price) return;
  if (!inCart(w.id)) { cart.push(w.id); saveCart(); $('i-buy').textContent = 'In your cart · View'; }
  renderCart(); openPanel('cart');
};
$('cart-go').onclick = () => { if (cart.length) openBuy(); };
function openBuy() {
  const items = cart.map(byId), w = items[0];
  $('b-img').src = w.img; $('b-img').alt = w.title; $('b-img').classList.toggle('wood', !!w.frame);
  $('b-title').textContent = items.map(i => i.title).join(', ');
  $('b-spec').textContent = items.length > 1 ? `${items.length} original works` : `${w.year} · ${w.medium} · ${w.size}`;
  $('b-items').innerHTML = items.map(i => `<div><dt>${esc(i.title)}</dt><dd>${fmt(i.price)}</dd></div>`).join('');
  $('cert-title').textContent = w.title + (items.length > 1 ? ` (and ${items.length - 1} more)` : '');
  $('cert-spec').textContent = `${w.year} · ${w.medium} · ${w.size}`;
  $('cert-no').textContent = `No. AR-${w.year}-${String(W.indexOf(w) + 1).padStart(3, '0')}`;
  totals(); certName(); show(0);
  openPanel('buy');
}
function totals() {
  const studio = $('d-studio').checked;
  $('b-ship-row').querySelector('dd').textContent = studio ? 'Collected from the studio' : 'Quoted for your address';
  $('b-total').textContent = fmt(cart.reduce((t, id) => t + byId(id).price, 0)) + (studio ? '' : ' + shipping');
  $('addr').hidden = studio;
}
function certName() { $('cert-name').textContent = $('b-certname').value.trim() || $('b-name').value.trim() || 'the collector'; }
['d-white', 'd-studio'].forEach(id => $(id).addEventListener('change', totals));
['b-name', 'b-certname'].forEach(id => $(id).addEventListener('input', certName));

const steps = [...document.querySelectorAll('#bform .step')];
function show(i) {
  bstep = i;
  steps.forEach((s, j) => s.hidden = j !== i);
  [...$('steps').children].forEach((li, j) => { li.className = j === i ? 'on' : j < i ? 'past' : ''; });
  $('steps').hidden = i === 4;
  $('b-back').style.visibility = i === 0 || i === 4 ? 'hidden' : 'visible';
  $('b-next').textContent = ['Begin', 'Continue', 'Continue', 'Request acquisition', 'Return to the wall'][i];
  $('b-next').hidden = i === 3 && PAY;   // Stripe's form has its own Pay button
  if (i === 3 && PAY) startPayment();
  document.querySelectorAll('#bform .err').forEach(e => e.remove());
  panels.buy.scrollTop = 0;
}
// ---------- card payment (Stripe embedded form) ----------
const ST = S.stripe || {}, PAY = !!(ST.publishableKey && ST.endpoint);
const API = (ST.endpoint || '').replace(/\/+$/, '');
const APPEARANCE = { theme: 'night', labels: 'auto', inputs: 'spaced',
  variables: { borderRadius: '4px', colorBackground: '#ffffff', colorDanger: '#960d28', colorPrimary: '#000000', colorSuccess: '#6a907a', colorText: '#30313d', fontFamily: 'default', fontSizeBase: '16px', spacingUnit: '4px' } };
if (PAY) { $('pay-live').hidden = false; $('pay-request').hidden = true; $('step-pay').textContent = 'Payment'; $('b-terms').required = false; }
const stripeReady = () => new Promise((res, rej) => { let n = 0; const t = setInterval(() => { if (window.Stripe) { clearInterval(t); res(window.Stripe); } else if (++n > 100) { clearInterval(t); rej(new Error('Stripe.js did not load')); } }, 100); });
let payKey = '', payForm = null;
async function startPayment() {
  const meta = {
    name: $('b-name').value.trim(), phone: $('b-phone').value.trim(), country: $('b-country').value.trim(),
    certificate_name: $('b-certname').value.trim(), private_viewing: $('b-viewing').checked ? 'yes' : '',
    delivery: $('d-studio').checked ? 'Collect from studio' : 'Insured shipping (quote shipping separately)',
    address: $('d-studio').checked ? '' : [$('b-addr').value, $('b-zip').value, $('b-city').value].map(v => v.trim()).filter(Boolean).join(', '),
    delivery_window: $('d-studio').checked ? '' : $('b-when').value,
  };
  const body = { items: cart.filter(id => (byId(id) || {}).price), email: $('b-email').value.trim(), meta };
  const key = JSON.stringify(body);
  if (key === payKey && payForm) return;          // same order, keep the form that is already there
  payKey = key;
  if (payForm) { try { payForm.destroy ? payForm.destroy() : payForm.unmount(); } catch (e) {} payForm = null; }
  $('checkout-form').innerHTML = ''; const wait = $('pay-wait'); wait.hidden = false; wait.textContent = 'Preparing secure payment…';
  try {
    const stripe = (await stripeReady())(ST.publishableKey);
    const clientSecret = fetch(API + '/create-checkout-session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: key })
      .then(r => r.json()).then(j => { if (!j.client_secret) throw new Error(j.error || 'No client secret'); return j.client_secret; });
    await clientSecret;
    if (key !== payKey) return;                     // the visitor changed something meanwhile
    const checkout = stripe.initCheckoutFormSdk({ clientSecret, appearance: APPEARANCE });
    payForm = checkout.createForm({ layout: 'expanded' });
    payForm.mount('#checkout-form');
    wait.hidden = true;
    const la = await checkout.loadActions();
    if (la.type === 'success') {
      payForm.on('confirm', async event => {
        try { await la.actions.confirm({ formConfirmEvent: event }); }   // Stripe sends the buyer back with ?session_id=
        catch (error) { console.error('Payment confirmation error:', error); }
      });
    }
  } catch (err) {
    console.error(err); payKey = '';
    wait.hidden = false; wait.textContent = `The payment form could not load. Please try again in a moment, or write to ${S.email}.`;
  }
}
// Back from Stripe: show the confirmation
async function paymentReturn() {
  const q = new URLSearchParams(location.search), id = q.get('session_id');
  if (!id || !PAY) return;
  q.delete('session_id'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  try {
    const j = await fetch(API + '/session-status?session_id=' + encodeURIComponent(id)).then(r => r.json());
    if (j.status !== 'complete') { renderCart(); openPanel('cart'); return; }
    if (cart.length) openBuy(); else openPanel('buy');
    cart = []; saveCart();
    $('done-h').textContent = 'Thank you. The work is yours';
    $('done-lead').textContent = `Your payment is confirmed${j.email ? ' and a receipt is on its way to ' + j.email : ''}. Alva will be in touch personally within 24 hours.`;
    $('done-1').innerHTML = '<b>Within 24 hours</b>A personal note from Alva, with the shipping cost for your address or a time to collect from the studio.';
    $('b-note-out').textContent = '';
    show(4);
  } catch (e) { console.error(e); }
}

function valid(i) {
  const need = { 1: ['b-name', 'b-email', 'b-phone', 'b-country'], 2: $('d-studio').checked ? [] : ['b-addr', 'b-zip', 'b-city'], 3: [] }[i] || [];
  let ok = true;
  need.forEach(id => {
    const el = $(id), bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
    el.classList.toggle('bad', bad); if (bad) ok = false;
  });
  if (i === 3 && !$('b-terms').checked) ok = false;
  document.querySelectorAll('#bform .err').forEach(e => e.remove());
  if (!ok) {
    const p = document.createElement('p'); p.className = 'err';
    p.textContent = i === 3 ? 'Please confirm the note above to continue.' : 'Please fill in the highlighted fields.';
    steps[i].append(p);
  }
  return ok;
}
$('b-back').onclick = () => show(Math.max(0, bstep - 1));
$('bform').addEventListener('submit', e => {
  e.preventDefault();
  if (bstep === 4) { closePanels(); $('bform').reset(); totals(); return; }
  if (!valid(bstep)) return;
  if (bstep === 3) {
    const d = new Date();
    $('ref').textContent = `AR-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    $('b-note-out').textContent = 'Preview only: requests are not sent anywhere yet.';
    cart = []; saveCart();
  }
  show(bstep + 1);
});

// ---------- start ----------
addEventListener('resize', () => { if (state === 'focus') unfocus(); layout(); });
layout();
x = pos[0] - gap * 0.6; target = pos[0];
draw(true);
renderCart();
route();
paymentReturn();
requestAnimationFrame(tick);
}
