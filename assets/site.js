{
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = v => Math.min(1, Math.max(0, v));
  const live = /(^|\.)ironmodus\.com$/.test(location.hostname);
  if (live) $('.switch')?.remove();

  // Scroll: one slow, eased movement of the opening picture. --p runs 0 to 1 over the steps, --q over the first screen.
  const stage = $('[data-stage]'), top = $('.top');
  let want = 0, now = 0, ticking = false;
  const paint = () => {
    now += (want - now) * .085; if (Math.abs(want - now) < .0008) now = want;
    const run = Math.max(1, stage.offsetHeight - innerHeight), first = clamp(now * run / (innerHeight * .85));
    stage.style.setProperty('--p', now.toFixed(4)); stage.style.setProperty('--q', (first * first * (3 - 2 * first)).toFixed(4));
    ticking = now !== want; if (ticking) requestAnimationFrame(paint);
  };
  // Sample dealerships
  const DEALERS = [
    { name: 'Northfork Lifts', mono: 'N', main: '#15356b', accent: '#ffb81c', line: 'Lifts that show up ready to work.', machine: '2020 boom lift', spec: '34 ft, electric, 410 hours', price: '$27,900', phone: '(555) 010-0142', url: 'northfork.ironmodus.com', pic: 'lift' },
    { name: 'Tallgrass Dirt & Ag', mono: 'T', main: '#5a2418', accent: '#f2a33a', line: 'Used iron from people who run it.', machine: '2018 wheel loader', spec: '3.5 yd bucket, 4,120 hours', price: '$112,000', phone: '(555) 010-0177', url: 'tallgrass.ironmodus.com', pic: 'loader' },
    { name: 'Harbor Access Co.', mono: 'H', main: '#22303c', accent: '#3fd0c0', line: 'The right reach, without the runaround.', machine: '2021 telehandler', spec: '7,000 lb, diesel, 2,310 hours', price: '$81,500', phone: '(555) 010-0119', url: 'harboraccess.ironmodus.com', pic: 'tele' }
  ];
  const show = n => {
    const d = DEALERS[n], T = Brand.tokens(d.main, d.accent);
    for (const k of ['--brand', '--accent', '--on-accent']) $('.site').style.setProperty(k, T[k]);
    const words = () => { all('.mock [data-k]').forEach(e => e.textContent = d[e.dataset.k]); $('.mock').classList.remove('swap'); };
    clearTimeout(show.t); if (show.ran && !still) { $('.mock').classList.add('swap'); show.t = setTimeout(words, 280); } else words(); show.ran = true;
    all('.pics img').forEach((m, i) => m.classList.toggle('on', i === n));
    all('.pick button').forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  };
  DEALERS.forEach((d, i) => {
    const b = document.createElement('button'), c = document.createElement('i'); b.type = 'button'; c.style.background = `linear-gradient(90deg,${d.main} 50%,${d.accent} 50%)`;
    b.append(...($('.pick').dataset.first ? [c, d.name] : [d.name, c])); b.addEventListener('click', () => tinted() ? colors.go(i) : show(i)); $('.pick').append(b);
  });
  show(0);

  // Pinned sequences (steps, product options). Trackpads keep coasting after a swipe, which used to run through
  // every item at once. While the screen is pinned, each item is held for HOLD ms before the page may move past it.
  const HOLD = 620;
  let guided = -1e9;                                   // time of the last wheel or touch; links, keys and scrollbar move freely
  const jump = y => scrollTo({ top: y, behavior: 'instant' });
  const sequence = (box, n, show, active = () => true, hold = HOLD) => {
    let cur = 0, at = 'above', since = 0;
    const pin = box.querySelector('.pin');
    const place = () => { const off = parseFloat(getComputedStyle(pin).top) || 0; return { start: scrollY + box.getBoundingClientRect().top - off, len: box.offsetHeight - pin.offsetHeight }; };
    const put = i => { if (i !== cur) { cur = i; show(i); } since = performance.now(); };
    const update = () => {
      if (!active()) return;
      const { start, len } = place(), seg = len / n, y = scrollY - start, now = performance.now();
      const spot = Math.min(n - 1, Math.max(0, Math.floor(y / seg)));
      if (still || now - guided > 1200) { at = y < 0 ? 'above' : y > len ? 'below' : 'in'; if (spot !== cur) put(spot); return; }
      guided = Math.max(guided, now - 900);          // coasting after the fingers lift still counts
      if (at === 'above') { if (y < 0) return; at = 'in'; put(0); }
      if (at === 'below') { if (y > len) return; at = 'in'; put(n - 1); }
      const held = now - since < hold, last = cur === n - 1, slack = Math.min(120, seg / 2);
      const hi = seg * (cur + 1), lo = seg * cur;
      if (y >= (last && held ? hi - slack : hi)) { if (held) return jump(start + (last ? hi - slack : hi - 1)); if (last) { at = 'below'; return; } put(cur + 1); if (y > seg * (cur + 1)) jump(start + seg * (cur + .5)); }
      else if (y < (!cur && held ? slack : lo)) { if (held) return jump(start + (cur ? lo : slack)); if (!cur) { at = 'above'; return; } put(cur - 1); if (y < seg * cur) jump(start + seg * (cur + .5)); }
    };
    const busy = down => active() && at === 'in' && performance.now() - since < hold;
    const go = i => { guided = -1e9; const { start, len } = place(); scrollTo({ top: start + len * (i + .5) / n, behavior: still ? 'auto' : 'smooth' }); };
    return { update, busy, go };
  };
  const mark = (set, i) => set.forEach((x, k) => { x.classList.toggle('on', k === i); x.classList.toggle('past', k < i); });
  const run = $('[data-seq]'), panels = [...run.querySelectorAll('.panels li')], rail = [...run.querySelectorAll('.rail button')];
  const steps = sequence(run, panels.length, i => { run.dataset.step = i; mark(panels, i); mark(rail, i); });
  rail.forEach((b, i) => b.addEventListener('click', () => steps.go(i)));

  const rows = all('.rows.pickable > li'), tour = $('[data-tour]'), pinned = () => getComputedStyle(tour.firstElementChild).position === 'sticky';
  const open = i => { mark(rows, i); rows.forEach((x, k) => x.querySelector('.tb').setAttribute('aria-expanded', k === i)); };
  const options = sequence(tour, rows.length, open, pinned);
  const choose = i => pinned() ? options.go(i) : open(i);
  rows.forEach((li, i) => li.querySelector('.tb').addEventListener('click', () => choose(i)));
  open(0);
  const tint = $('[data-tint]'), tinted = () => getComputedStyle(tint.firstElementChild).position === 'sticky';
  const colors = sequence(tint, 3, i => show(i), tinted, 950);
  const playSteps = steps.update, playTour = () => { options.update(); colors.update(); };
  addEventListener('wheel', e => { guided = performance.now(); if (!still && !e.ctrlKey && e.cancelable && (steps.busy() || options.busy() || colors.busy())) e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', () => { guided = performance.now(); }, { passive: true });
  addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) guided = -1e9; }, true);
  const marks = all('[data-mark]').map(a => [a, $(a.dataset.mark)]).filter(x => x[1]);
  const onScroll = () => {
    const r = stage.getBoundingClientRect(); top.classList.toggle('lit', r.bottom < 90);
    want = clamp(-r.top / Math.max(1, r.height - innerHeight * (stage.matches('.pan') ? 0 : 1)));
    if (still) { stage.style.setProperty('--q', want > .02 ? 1 : 0); } else if (!ticking && now !== want) { ticking = true; requestAnimationFrame(paint); }
    playSteps(); playTour();
    let cur = null; for (const m of marks) if (m[1].getBoundingClientRect().top < innerHeight * .4) cur = m;
    if (cur && cur[1].getBoundingClientRect().bottom < innerHeight * .15) cur = null;
    marks.forEach(m => m[0].classList.toggle('on', m === cur));
    const pill = $('.cap i'); if (pill) { pill.style.opacity = cur ? 1 : 0; if (cur) { pill.style.left = cur[0].offsetLeft + 'px'; pill.style.width = cur[0].offsetWidth + 'px'; } }
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // Menus
  const drops = all('.top details');
  drops.forEach(d => { d.querySelectorAll('a').forEach(a => a.addEventListener('click', () => d.open = false)); });
  addEventListener('click', e => drops.forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; drops.forEach(d => d.open = false); });

  all('[data-open]').forEach(a => a.addEventListener('click', e => { if (pinned()) { e.preventDefault(); choose(+a.dataset.open); } else if (rows[a.dataset.open]) open(+a.dataset.open); }));

  // Photo cards
  const wall = $('.arrows') && $('.wall');
  if (wall) all('.arrows button').forEach((b, i) => b.addEventListener('click', () => wall.scrollBy({ left: (i ? 1 : -1) * (wall.firstElementChild.offsetWidth + 16), behavior: still ? 'auto' : 'smooth' })));

  // Back to top: appears at the footer, stays while scrolling back up, and goes away at the middle of the page
  const up = $('.up'), foot = $('footer');
  let upOn = false;
  const playUp = () => {
    const mid = (root.scrollHeight - innerHeight) / 2, atFoot = foot.getBoundingClientRect().top < innerHeight - 30;
    const on = atFoot || (upOn && scrollY > mid); if (on === upOn) return;
    upOn = on; up.classList.toggle('on', on); up.tabIndex = on ? 0 : -1;
  };
  addEventListener('scroll', playUp, { passive: true }); addEventListener('resize', playUp); playUp();
  up.addEventListener('click', () => { guided = -1e9; scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); $('.logo').focus({ preventScroll: true }); });

  // Walkthrough form
  const form = $('form[name=walkthrough]'), said = $('#said');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!live) { said.textContent = 'This is a preview, so nothing was sent. On the live site this goes to IronModus.'; return; }
    const btn = form.querySelector('button'); btn.disabled = true; said.textContent = 'Sending…';
    try {
      const r = await fetch('/api/walkthrough', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (!r.ok) throw 0;
      form.reset(); said.textContent = 'Thanks. We have your request and will get back to you.';
    } catch { said.textContent = 'That didn’t send. Please email hello@ironmodus.com instead.'; }
    btn.disabled = false;
  });
}
