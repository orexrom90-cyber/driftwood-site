(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width:820px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* ---------- the tide ---------- */
  const tide = $('#tide'), stage = $('.stage'), hero = $('.hero'), under = $('.under'),
        scatter = $('.scatter'), spread = $('.spread'), melt = $('.melt'), nav = $('.nav');
  const sand = Tide.sand($('.sand')), water = Tide.water($('.water')), sea = Tide.water($('.water2'));
  const quiet = () => small.matches ? 1.2 : .62;
  const START = () => small.matches ? .70 : .615;
  const live = !!(sand && water) && !calm;
  if (live) tide.classList.add('live');
  if (!water) tide.classList.add('flat');

  let p = 0, seen = true, footSeen = false;
  function target() {
    const r = tide.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight), 0, 1);
  }
  // where the edge of the sea is, as a share of the screen height
  function shoreAt(p) {
    const s = START();
    return s + (1.42 - s) * ease(.05, .40, p) - (1.42 - .035) * ease(.60, .87, p);
  }
  // the same photos float up through the water and settle in the order they were taken
  const figs = $$('.days figure').map(el => ({ el, img: $('img', el), rest: [...el.children].slice(1), from: $(el.dataset.from, scatter) }));
  const heads = $$('.u-head,.days h3');
  function measure() {
    const o = stage.getBoundingClientRect();
    figs.forEach(f => {
      f.img.style.transform = '';
      const r = f.img.getBoundingClientRect(), s = f.from, w = s.offsetWidth;
      f.x = w ? s.offsetLeft + w / 2 - (r.left - o.left + r.width / 2) : 0;
      f.y = w ? s.offsetTop + s.offsetHeight / 2 - (r.top - o.top + r.height / 2) : innerHeight * .6;
      f.k = w ? w / r.width : 1.2;
      f.r = w ? parseFloat(getComputedStyle(s).getPropertyValue('--r')) : 8;
    });
  }
  function sort(t, p) {
    figs.forEach((f, i) => {
      const k = ease(.25 + i * .01, .40 + i * .01, p), far = 1 - k;
      const bob = Math.sin(t * .8 + i * 1.7) * 9 * far;
      f.img.style.transform = `translate(${f.x * far}px,${f.y * far + bob}px) rotate(${f.r * far + bob * .3}deg) scale(${1 + (f.k - 1) * far})`;
      f.img.style.opacity = ease(.23 + i * .004, .34 + i * .004, p);
      const c = ease(.42 + i * .01, .46 + i * .01, p);
      f.rest.forEach(e => { e.style.opacity = c; });
    });
    const h = ease(.36, .43, p);
    heads.forEach(e => { e.style.opacity = h; });
  }
  function paint(t) {
    const H = water.h, s = shoreAt(p) * H;
    sand.draw(t, s); water.draw(t, s, false, 0, quiet());
    const out = ease(.08, .24, p);
    hero.style.opacity = 1 - out;
    hero.style.transform = `translateY(${-60 * out}px)`;
    hero.style.visibility = out > .99 ? 'hidden' : '';
    const u = ease(.22, .24, p) * (1 - ease(.60, .67, p));
    if (u > 0) sort(t, p);
    under.style.opacity = u;
    under.style.visibility = u < .01 ? 'hidden' : 'visible';
    // the swap happens while the sea covers everything
    const found = p > .5;
    scatter.style.visibility = found ? 'hidden' : '';
    spread.style.visibility = found ? 'visible' : 'hidden';
    melt.style.opacity = ease(.88, 1, p);
    const n = 1 - ease(.62, .72, p);
    nav.style.opacity = n; nav.style.visibility = n < .01 ? 'hidden' : '';
  }
  function resize() {
    if (sand && water) { sand.size(); water.size(); }
    if (sea) sea.size();
    if (live) measure();
  }
  addEventListener('resize', resize);
  resize();

  function footer(t) {
    // canvas is flipped: the shoreline is measured up from the bottom
    const h = sea.h, top = small.matches ? 130 : 150;
    sea.draw(t, h - top, true, 900, small.matches ? 1.2 : .66);
  }

  if (live) {
    p = target();
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.target === tide) seen = e.isIntersecting; else footSeen = e.isIntersecting;
    }));
    io.observe(tide); io.observe($('#start'));
    let last = 0, slow = 0, count = 0;
    addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    const loop = now => {
      const gap = now - last, dt = Math.min(.4, gap / 1000); last = now;
      if ((seen || footSeen) && gap < 120) {
        count++; if (gap > 24) slow++;
        if (count === 60) { if (slow > 36) { sand.soften(); water.soften(); if (sea) sea.soften(); } count = slow = 0; }
      }
      if (seen) { p += (target() - p) * (1 - Math.exp(-dt * 7)); paint(now / 1000); }
      if (footSeen && sea) footer(now / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    const still = () => {
      if (sand && water) { const s = START() * water.h; sand.draw(4, s); water.draw(4, s, false, 0, quiet()); }
      if (sea) footer(4);
    };
    still(); addEventListener('resize', still); addEventListener('load', () => { resize(); still(); });
  }
  if (window.ResizeObserver) new ResizeObserver(() => { if (sea) { sea.size(); footer(4); } }).observe($('#start'));

  /* ---------- one question ---------- */
  const QA = [
    ['21:04', 'Who was the dog?', 'Biscuit! Belongs to the ferry café', 'Someone walked past with a small red dog called Biscuit, told us it would rain by four, and kept going.'],
    ['20:41', 'You stood here for an hour. What happened?', 'Nothing. That was the good part', 'We stood among the stones for an hour. Nothing happened, and that was the good part.'],
    ['21:17', 'Twelve photos of a mug?', 'It was the good mug', 'We watched the rest of it from the kitchen window, taking turns with the good mug.']
  ];
  const swap = (el, text) => { el.textContent = text; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); };
  $$('.q-list button').forEach((b, i, all) => b.addEventListener('click', () => {
    all.forEach(o => o.setAttribute('aria-pressed', o === b));
    $$('.q-photo img').forEach((m, j) => m.classList.toggle('on', i === j));
    $('#q-time').textContent = QA[i][0]; swap($('#q-ask'), QA[i][1]); swap($('#q-ans'), QA[i][2]); swap($('#became'), QA[i][3]);
    $('#dogform').hidden = i !== 0;
  }));
  // a name typed here is used in the story further down as well
  let dog = 'Biscuit';
  $('#dogform').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#dog').value.trim().replace(/[\s.!?,]+$/, '');
    if (!v) { $('#dog').focus(); return; }
    QA[0][2] = QA[0][2].replace(dog, () => v); QA[0][3] = QA[0][3].replace(dog, () => v); dog = v;
    swap($('#q-ans'), QA[0][2]); swap($('#became'), QA[0][3]);
    $('.ln .dog').textContent = dog; $$('.src .dog').forEach(n => { n.textContent = dog; });
    $('#dog').value = '';
  });

  /* ---------- sources ---------- */
  const shot = (f, alt, pos) => `<div class="shot"><img src="img/${f}.webp" alt="${alt}" style="--p:${pos}"></div>`;
  const said = t => `<p class="said">${t}</p>`;
  const from = (a, b) => `<p class="from"><b>${a}</b>${b}</p>`;
  const SRC = [
    shot('ferry', 'A ferry crossing dark blue water', '55% 60%') + said('ferry 40 min late. nobody minds??') + from('Your note, and a photo', 'Tuesday, 10:52, on the pier'),
    shot('ripples', 'Wet rippled sand reaching to the hills', '50% 40%') + from('Your photo, and a tide table', 'Tuesday, 14:35, Luskentyre at low tide'),
    shot('dog', 'Someone in a hat walking a small red dog by the water', '50% 82%') + said('<span class="dog"></span>! Belongs to the ferry café') + from('Your photo, and your answer that evening', 'Tuesday, 15:12 and 21:04'),
    said('rained at ten to four, as promised') + from('Your note, checked against the weather', 'Tuesday, light rain on Harris from 15:50'),
    shot('mug', 'A yellow mug on a windowsill with rain on the glass', '60% 80%') + said('It was the good mug') + from('Twelve photos, and your answer', 'Tuesday, 16:20, and Wednesday, 21:17')
  ];
  const lines = $$('.ln'), src = $('#src'), col = $('#src-col');
  let cur = -1;
  function pick(i, toggle) {
    if (i === cur && !toggle) return;
    if (i === cur && toggle && small.matches) { cur = -1; src.remove(); lines.forEach(l => { l.classList.remove('on'); l.setAttribute('aria-expanded', false); }); return; }
    cur = i;
    lines.forEach((l, j) => { l.classList.toggle('on', i === j); l.setAttribute('aria-expanded', i === j); });
    src.innerHTML = SRC[i];
    $$('.dog', src).forEach(n => { n.textContent = dog; });
    place();
    src.classList.remove('swap'); void src.offsetWidth; src.classList.add('swap');
  }
  function place() {
    if (cur < 0) return;
    if (small.matches) lines[cur].after(src); else col.append(src);
  }
  lines.forEach((l, i) => {
    l.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !small.matches) pick(i); });
    l.addEventListener('click', () => pick(i, true));
    l.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i, true); } });
  });
  pick(small.matches ? 1 : 2);
  small.addEventListener('change', () => { if (cur < 0) pick(1); place(); });

  /* ---------- length ---------- */
  const box = $('#l-box'), texts = $$('.l-text'), radios = $$('.len input'), puck = $('.puck');
  function setLen() {
    const i = radios.findIndex(r => r.checked), lab = radios[i].parentElement;
    texts.forEach((t, j) => t.classList.toggle('on', i === j));
    box.style.height = texts[i].offsetHeight + 'px';
    puck.style.width = lab.offsetWidth + 'px';
    puck.style.transform = `translateX(${lab.offsetLeft}px)`;
  }
  radios.forEach(r => r.addEventListener('change', setLen));
  addEventListener('resize', setLen); setLen();
  if (document.fonts) document.fonts.ready.then(setLen);

  /* ---------- books ---------- */
  const books = $$('.book');
  // covers of closed books have no width, so the browser would only fetch them after the click
  new IntersectionObserver((es, io) => es.forEach(e => {
    if (e.isIntersecting) { $$('.cover img').forEach(m => { m.loading = 'eager'; }); io.disconnect(); }
  }), { rootMargin: '1200px' }).observe($('#shelf'));
  const first = $('#first');
  first.textContent = $('.book.open .leaf').textContent;
  books.forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('open')) return;
    books.forEach(o => { o.classList.toggle('open', o === b); o.setAttribute('aria-expanded', o === b); });
    swap(first, $('.leaf', b).textContent);
  }));

  /* ---------- sign-up (front end only: connect a mail service here) ---------- */
  const form = $('#form'), email = $('#email'), msg = $('#msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = email.value.trim(), ok = /^\S+@\S+\.\S+$/.test(v);
    email.setAttribute('aria-invalid', !ok);
    if (!ok) { msg.textContent = v ? 'That address is missing something. It should look like you@example.com.' : 'Type your email first, so we know where to send the link.'; email.focus(); return; }
    msg.textContent = 'That address works. Driftwood is only a concept for now, so nothing was sent or saved.';
    form.reset();
  });
})();
