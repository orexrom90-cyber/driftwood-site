/* On phones the Trips / Cities switch steps aside while you read down and returns when you scroll up. */
(function () {
  const bar = document.querySelector('.switch'), phone = matchMedia('(max-width:820px)');
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
    if (y < 80 || !phone.matches) { bar.classList.remove('away'); last = y; return; }
    if (Math.abs(y - last) < 10) return;      // ignore a trembling finger
    bar.classList.toggle('away', y > last);
    last = y;
  }, { passive: true });
})();
