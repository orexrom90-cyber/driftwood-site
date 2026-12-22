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

  let p = 0, seen = true, footSeen = false, dirty = true;
  function target() {
    const r = tide.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight), 0, 1);
  }
  // where the edge of the sea is, as a share of the screen height
  function shoreAt(p) {
    const s = START();
    return s + (1.42 - s) * ease(.05, .40, p) - (1.42 - .035) * ease(.56, .85, p);
  }
  function paint(t) {
    const H = water.h, s = shoreAt(p) * H;
    sand.draw(t, s); water.draw(t, s, false, 0, quiet());
    const out = ease(.08, .24, p);
    hero.style.opacity = 1 - out;
    hero.style.transform = `translateY(${-60 * out}px)`;
    hero.style.visibility = out > .99 ? 'hidden' : '';
    const u = ease(.36, .43, p) * (1 - ease(.55, .62, p));
    under.style.opacity = u;
    under.style.visibility = u < .01 ? 'hidden' : 'visible';
    // the swap happens while the sea covers everything
    const found = p > .5;
    scatter.style.visibility = found ? 'hidden' : '';
    spread.style.visibility = found ? 'visible' : 'hidden';
    melt.style.opacity = ease(.86, 1, p);
    const n = 1 - ease(.58, .68, p);
    nav.style.opacity = n; nav.style.visibility = n < .01 ? 'hidden' : '';
  }
  function resize() {
    if (sand && water) { sand.size(); water.size(); }
    if (sea) sea.size();
    dirty = true;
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
    ['21:04', 'Who was the dog?', 'Biscuit! Belongs to the ferry café'],
    ['20:41', 'You stood here for an hour. What happened?', 'Nothing. That was the good part'],
    ['21:17', 'Twelve photos of a mug?', 'It was the good mug']
  ];
  const swap = (el, text) => { el.textContent = text; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); };
  $$('.q-list button').forEach((b, i, all) => b.addEventListener('click', () => {
    all.forEach(o => o.setAttribute('aria-pressed', o === b));
    $$('.q-photo img').forEach((m, j) => m.classList.toggle('on', i === j));
    $('#q-time').textContent = QA[i][0]; swap($('#q-ask'), QA[i][1]); swap($('#q-ans'), QA[i][2]);
  }));

  /* ---------- sources ---------- */
  const shot = (f, alt, pos) => `<div class="shot"><img src="img/${f}.webp" alt="${alt}" style="--p:${pos}"></div>`;
  const said = t => `<p class="said">${t}</p>`;
  const from = (a, b) => `<p class="from"><b>${a}</b>${b}</p>`;
  const SRC = [
    shot('ferry', 'A ferry crossing dark blue water', '55% 60%') + said('ferry 40 min late. nobody minds??') + from('Your note, and a photo', 'Tuesday, 10:52, on the pier'),
    shot('ripples', 'Wet rippled sand reaching to the hills', '50% 40%') + from('Your photo, and a tide table', 'Tuesday, 14:35, Luskentyre at low tide'),
    shot('dog', 'Someone in a hat walking a small red dog by the water', '50% 82%') + said('Biscuit! Belongs to the ferry café') + from('Your photo, and your answer that evening', 'Tuesday, 15:12 and 21:04'),
    said('rained at ten to four, as promised') + from('Your note, checked against the weather', 'Tuesday, light rain on Harris from 15:50'),
    shot('mug', 'A yellow mug on a windowsill with rain on the glass', '60% 80%') + said('It was the good mug') + from('Twelve photos, and your answer', 'Wednesday, 21:17')
  ];
  const lines = $$('.ln'), src = $('#src'), col = $('#src-col');
  let cur = -1;
  function pick(i, toggle) {
    if (i === cur && !toggle) return;
    if (i === cur && toggle && small.matches) { cur = -1; src.remove(); lines.forEach(l => { l.classList.remove('on'); l.setAttribute('aria-expanded', false); }); return; }
    cur = i;
    lines.forEach((l, j) => { l.classList.toggle('on', i === j); l.setAttribute('aria-expanded', i === j); });
    src.innerHTML = SRC[i];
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
  books.forEach(b => b.addEventListener('click', () => books.forEach(o => {
    o.classList.toggle('open', o === b); o.setAttribute('aria-expanded', o === b);
  })));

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
