(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width:860px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const swap = (el, text) => { if (el.textContent === text) return; el.textContent = text; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); };

  /* Positions come from the 3D scene (blender/facade.py writes them), in % of the building.
     hours: when each window is lit, 17 = five in the afternoon, 26 = two at night. 'on' = lit from the start. */
  const HOUSE = {
    d: { rows: [66.422, 50.872, 35.322, 19.771], h: 13.953, cols: [40.75, 60.75, 80.75], w: 21.5,
      hours: [[19, 24], [18, 22], null, [20, 23], [20, 26], [20, 22], [19, 25], [19, 24], [18, 22], null, 'on', 'on'],
      pins: [[83, 5.4], [51.5, 21.7], [84.6, 37.6]], shop: [3, 80.4, 63.5] },
    m: { rows: [66.545, 57.403, 33.632, 10.776], h: 8.204, cols: [3.804, 46.196], w: 46.739,
      hours: [[20, 26], [18, 22], [19, 25], [19, 24], null, 'on', null, 'on'],
      pins: [[75, 2.7], [27.17, 11.9], [58, 18.4]], shop: [0, 88.2, 100] }
  };
  const facade = $('#facade'), lights = $('#lights'), pins = $$('.pin'), iron = $('#iron');
  let lit = [], hour = 20;

  function build() {
    const k = small.matches ? 'm' : 'd', H = HOUSE[k];
    lights.textContent = ''; lit = [];
    H.hours.forEach((t, i) => {
      if (!t) return;
      const e = document.createElement('i'), r = Math.floor(i / H.cols.length), c = i % H.cols.length;
      e.className = 'lit';
      e.style.cssText = `left:${H.cols[c]}%;top:${H.rows[r]}%;width:${H.w}%;height:${H.h}%;background-image:url(img/city/${k}-w${i}.webp)`;
      lights.append(e); lit.push([e, t]);
    });
    pins.forEach((p, i) => { p.style.left = H.pins[i][0] + '%'; p.style.top = H.pins[i][1] + '%'; });
    facade.style.setProperty('--sx', H.shop[0] + '%'); facade.style.setProperty('--sy', H.shop[1] + '%'); facade.style.setProperty('--sw', H.shop[2] + '%');
    let n = 0;
    lit.forEach(([e, t]) => { if (t === 'on') setTimeout(() => e.classList.add('on'), calm ? 0 : 700 + 900 * n++); });
    light();
  }
  const light = () => lit.forEach(([e, t]) => { if (t !== 'on') e.classList.toggle('on', hour >= t[0] && hour < t[1]); });

  /* ---------- look up ---------- */
  const UP = [
    'It belongs to the taller building behind. Street pressure gives out around the sixth floor, so the water is pumped up to a wooden tank and gravity brings it back down.',
    'The stone in the middle went in last. Until then a timber frame held the whole curve up, and once it was in place they could take the timber away.',
    'New York began asking for these in the 1860s, after a run of tenement fires. People have used them as bedrooms, gardens and box seats ever since.'
  ];
  const asks = $$('.ask button');
  const look = i => {
    asks.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); pins.forEach((b, j) => b.classList.toggle('on', i === j));
    swap($('#answer'), UP[i]);
  };
  [...asks, ...pins].forEach(b => b.addEventListener('click', () => look(+b.dataset.u)));

  /* ---------- look in ---------- */
  const NOTE = {
    17: 'Five o’clock. All the glass shows is the building across the street.',
    18: 'The lamp over the table comes on first. It did on Tuesday as well.',
    19: 'Somebody behind the curtains is practising the same four bars.',
    20: 'Dinner. Every window that’s going to be lit is lit.',
    21: 'The four bars again, nearly right this time.',
    22: 'The lamp over the table goes off. Dinner took two hours.',
    23: 'The practising has stopped. The light hasn’t.',
    24: 'The plants are still lit and nobody seems to be home. It must be a timer.',
    25: 'Only the long curtains now.',
    26: 'The last one went off while you were looking for your keys.'
  };
  const range = $('#hour'), clock = $('#clock');
  let mine = false;
  function setHour(h) {
    hour = h; const t = String(h % 24).padStart(2, '0') + ':00';
    range.value = h; range.style.setProperty('--f', (h - 17) / 9 * 100 + '%'); range.setAttribute('aria-valuetext', t);
    clock.textContent = t; swap($('#hour-note'), NOTE[h]); light();
  }
  range.addEventListener('input', () => { mine = true; setHour(+range.value); });
  range.addEventListener('pointerdown', () => { mine = true; });

  /* ---------- scroll: the evening passes, and the iron stands a little proud of the wall ---------- */
  const inn = $('#in');
  let queued = false;
  function scrolled() {
    queued = false;
    const f = facade.getBoundingClientRect(), mid = innerHeight / 2 - f.top;
    if (f.bottom > -200 && !calm) {
      // same as a camera at the middle of the screen: nearer things spread out from it
      iron.style.transform = `translateY(${-mid * .022}px) scale(1.022)`; iron.style.transformOrigin = '50% 0';
    }
    if (!mine && !calm) {
      const r = inn.getBoundingClientRect(), q = clamp((innerHeight * .8 - r.top) / (innerHeight * .75), 0, 1);
      const h = 17 + Math.round(q * 4);
      if (h !== hour) setHour(h);
    }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(scrolled); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

  /* ---------- look again ---------- */
  const VISIT = [
    ['Corner Lock & Key. You took the picture for the lettering, and because you’d never seen so many keys in one place.', 'The corner shop: a locksmith called Corner Lock & Key, with a board of keys in the window'],
    ['Brown paper on the glass. You didn’t write anything down, but you stood here for four minutes.', 'The corner shop: empty, with brown paper over the windows and a For lease sign'],
    ['A wine bar called Keyhole. Driftwood put your three photos side by side and asked whether you thought they knew.', 'The corner shop: a wine bar called Keyhole, lit up']
  ];
  const radios = $$('[name=visit]'), puck = $('.puck'), shops = $$('#shop picture');
  function visit() {
    const i = radios.findIndex(r => r.checked), lab = radios[i].parentElement;
    shops.forEach((s, j) => s.classList.toggle('on', i === j)); $('#shop').setAttribute('aria-label', VISIT[i][1]);
    puck.style.width = lab.offsetWidth + 'px'; puck.style.transform = `translateX(${lab.offsetLeft}px)`;
    swap($('#visit-note'), VISIT[i][0]);
  }
  radios.forEach(r => r.addEventListener('change', visit));
  addEventListener('resize', visit); if (document.fonts) document.fonts.ready.then(visit);

  /* ---------- look down: a map made of pavement lights ---------- */
  const MAP = {
    d: { cols: 36, v: [3, 12, 20, 29], h: [5, 13, 21, 30, 39], route: [[3, 60], [3, 30], [12, 30], [12, 21], [20, 21], [20, 13], [29, 13], [29, 5], [29, -3]], stops: [[3, 30], [12, 24], [20, 21], [27, 13], [29, 4]] },
    m: { cols: 24, v: [2, 9, 15, 21], h: [2, 7, 13], route: [[2, 24], [2, 13], [9, 13], [9, 7], [15, 7], [15, 2], [26, 2]], stops: [[2, 13], [9, 11], [10, 7], [15, 4], [20, 2]] }
  };
  const FOUND = [
    ['p-tank', 'A water tank on a roof at dusk', 'Your photo, 17:12, from the far pavement'],
    ['p-ladder', 'A fire escape seen from the pavement below', 'Your photo, 17:31, looking straight up'],
    ['p-sign', 'The Keyhole sign above a lit shopfront', 'Your third photo of this corner, 17:48'],
    ['p-window', 'Lit windows behind a fire escape', 'Your note, 19:20: “same 4 bars. x11”'],
    ['p-vault', 'Glass pavement lights, some of them glowing', 'Your photo, 21:05, almost home']
  ];
  const plate = $('#plate'), cv = $('#map'), cx = cv.getContext('2d'), lines = $$('.ln'), found = $('#found');
  const off = new Image(), on = new Image(); off.src = 'img/city/v-off.webp'; on.src = 'img/city/v-on.webp';
  let G = null, reach = 0, goal = 0, cur = -1, running = false;
  function grid() {
    const M = small.matches ? MAP.m : MAP.d, w = plate.clientWidth, h = plate.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const s = w / M.cols, rows = Math.ceil(h / s);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const lv = new Float32Array(M.cols * rows), at = new Float32Array(M.cols * rows).fill(-1), put = (x, y, f) => { if (x >= 0 && y >= 0 && x < M.cols && y < rows) f(y * M.cols + x); };
    M.v.forEach((x, i) => { for (let y = 0; y < rows; y++) for (let k = 0; k < 2; k++) put(x + k, y, n => lv[n] = i % 2 ? .1 : .15); });
    M.h.forEach((y, i) => { for (let x = 0; x < M.cols; x++) for (let k = 0; k < 2; k++) put(x, y + k, n => lv[n] = Math.max(lv[n], i % 2 ? .15 : .1)); });
    let d = 0; const stopAt = M.stops.map(() => 0);
    const pts = M.route.map(p => [p[0], Math.min(p[1], rows + 2)]);
    for (let i = 1; i < pts.length; i++) {
      let [x, y] = pts[i - 1]; const [X, Y] = pts[i], dx = Math.sign(X - x), dy = Math.sign(Y - y);
      while (x !== X || y !== Y) {
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x + a, y + b, n => { if (at[n] < 0) at[n] = d; });
        M.stops.forEach((q, j) => { if (q[0] === x && q[1] === y) stopAt[j] = d; });
        x += dx; y += dy; d++;
      }
    }
    G = { M, s, rows, lv, at, stopAt, end: d, dpr };
    if (cur >= 0) goal = stopAt[cur]; if (calm) reach = goal;
    draw();
  }
  function draw() {
    if (!G || !off.complete || !on.complete || !off.naturalWidth) return;
    const { M, s, rows, lv, at, dpr } = G, S = s * dpr, u = off.naturalWidth / 8;
    cx.globalAlpha = 1;
    for (let y = 0; y < rows; y += 8) for (let x = 0; x < M.cols; x += 8) cx.drawImage(off, Math.floor(x * S), Math.floor(y * S), Math.ceil(8 * S) + 1, Math.ceil(8 * S) + 1);
    for (let y = 0; y < rows; y++) for (let x = 0; x < M.cols; x++) {
      const n = y * M.cols + x; let a = lv[n];
      if (at[n] >= 0) { const q = clamp((reach - at[n]) / 2.5 + .5, 0, 1); a = .3 + .7 * q; }
      if (a < .01) continue;
      cx.globalAlpha = a; cx.drawImage(on, (x % 8) * u, (y % 8) * u, u, u, x * S, y * S, S, S);
    }
  }
  function tick() {
    const d = goal - reach;
    if (Math.abs(d) < .05) { reach = goal; draw(); running = false; return; }
    reach += Math.sign(d) * Math.min(Math.abs(d), Math.max(.12, Math.abs(d) * .07)); draw(); requestAnimationFrame(tick);
  }
  function stop(i) {
    if (i === cur) return; cur = i;
    lines.forEach((l, j) => { l.classList.toggle('on', i === j); l.setAttribute('aria-pressed', i === j); });
    const [f, alt, cap] = FOUND[i], im = $('img', found); im.src = `img/city/${f}.webp`; im.alt = alt; $('figcaption', found).textContent = cap;
    im.classList.remove('swap'); void im.offsetWidth; im.classList.add('swap');
    if (!G) return; goal = G.stopAt[i];
    if (calm) { reach = goal; draw(); } else if (!running) { running = true; requestAnimationFrame(tick); }
  }
  lines.forEach((l, i) => {
    l.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') stop(i); });
    l.addEventListener('click', () => stop(i));
    l.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stop(i); } });
  });
  // on phones the map stays put and follows the sentence being read
  function read() {
    if (!small.matches) return;
    const y = innerHeight * .7; if (lines[0].getBoundingClientRect().top > y) return;
    let i = 0; lines.forEach((l, j) => { if (l.getBoundingClientRect().top < y) i = j; }); stop(i);
  }
  addEventListener('scroll', read, { passive: true });
  const arrive = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { arrive.disconnect(); if (cur < 0) stop(small.matches ? 0 : 4); } }, { threshold: .35 });
  arrive.observe(plate);
  off.onload = on.onload = draw;
  new ResizeObserver(grid).observe(plate);

  small.addEventListener('change', () => { build(); visit(); ask(); });
  build(); if (!calm) setHour(17); else setHour(20); visit(); ask();

  /* ---------- sign-up (front end only: connect a mail service here) ---------- */
  const form = $('#form'), email = $('#email'), msg = $('#msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = email.value.trim(), ok = /^\S+@\S+\.\S+$/.test(v);
    email.setAttribute('aria-invalid', !ok);
    if (!ok) { msg.textContent = v ? 'That address is missing something. It should look like you@example.com.' : 'Type your email first, so we know where to send the link.'; email.focus(); return; }
    msg.textContent = `The link is on its way to ${v}. Open it on your phone.`;
    form.reset();
  });
})();
