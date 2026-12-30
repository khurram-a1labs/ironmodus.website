{
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = v => Math.min(1, Math.max(0, v));
  const live = /(^|\.)ironmodus\.com$/.test(location.hostname);

  // Opening picture: --p runs 0 to 1 over the steps, --q over the first screen. Only transforms change, so it stays smooth.
  const stage = $('[data-stage]'), film = $('.film'), top = $('.top');
  let want = 0, now = 0, ticking = false, seen = 0;
  const paint = t => {
    const dt = Math.min(50, t - seen || 16); seen = t;
    now += (want - now) * (1 - Math.exp(-dt / 110)); if (Math.abs(want - now) < .0004) now = want;
    const run = Math.max(1, stage.offsetHeight - innerHeight), first = clamp(now * run / (innerHeight * .85));
    film.style.setProperty('--p', now.toFixed(5)); film.style.setProperty('--q', (first * first * (3 - 2 * first)).toFixed(5));
    ticking = now !== want; if (ticking) requestAnimationFrame(paint);
  };
  const mark = (set, i) => set.forEach((x, k) => { x.classList.toggle('on', k === i); x.classList.toggle('past', k < i); });
  // The network: who can see a machine. Each choice has its own colour, so the change is easy to follow.
  const SHARE = [
    { name: 'Private', note: 'Partners you select', color: '#0b0d0f', text: '#ffffff', sees: 2, item: '2021 telehandler' },
    { name: 'Members only', note: 'Anyone in the network', color: '#023531', text: '#ffffff', sees: 3, item: '2019 wheel loader' },
    { name: 'Public', note: 'Everyone', color: '#e6f2ee', text: '#023531', sees: 4, item: '2020 excavator' }
  ];
  const netPics = all('.share .shots img');
  const show = n => {
    const d = SHARE[n]; mark(netPics, n); $('.share [data-k=name]').textContent = d.item;
    $('.site').style.setProperty('--brand', d.color); $('.site').style.setProperty('--fg', d.text); $('.share [data-k=head]').textContent = d.name;
    all('.share li').forEach((li, i) => li.classList.toggle('yes', i < d.sees));
    all('.pick button').forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  };
  SHARE.forEach((d, i) => {
    const b = document.createElement('button'), c = document.createElement('span'); b.type = 'button'; c.textContent = d.note;
    b.append(d.name, c); b.addEventListener('click', () => tinted() ? colors.go(i) : show(i)); $('.pick').append(b);
  });
  show(0);

  // Pinned sequences (the three parts, the machine's steps, the sharing choices).
  // The page is never pulled back. Two things keep the steps in order on a fast swipe:
  // 1. the wheel moves a target that stops briefly inside each step, and the page glides to that target;
  // 2. the picture and text always change one step at a time, even when the page is moved quickly by touch or keys.
  const sequences = [];
  const sequence = (box, n, show, active = () => true, hold = 620) => {
    const pin = box.querySelector('.pin'), s = { n, hold, active, until: 0 };
    let cur = 0, aim = 0, timer = 0;
    s.place = () => { const off = parseFloat(getComputedStyle(pin).top) || 0; return { start: scrollY + box.getBoundingClientRect().top - off, len: box.offsetHeight - pin.offsetHeight }; };
    const next = () => { timer = 0; if (aim === cur) return; cur += Math.sign(aim - cur); show(cur); timer = setTimeout(next, 260); };
    s.update = () => {
      if (!active()) return;
      const { start, len } = s.place(), y = scrollY - start;
      aim = Math.min(n - 1, Math.max(0, Math.floor(y / (len / n))));
      if (aim === cur) return;
      if (still || y < -innerHeight || y > len + innerHeight) { clearTimeout(timer); timer = 0; cur = aim; show(cur); } else if (!timer) next();
    };
    s.go = i => { const { start, len } = s.place(); goal = null; scrollTo({ top: start + len * (i + .5) / n, behavior: still ? 'auto' : 'smooth' }); };
    sequences.push(s); return s;
  };
  let goal = null, pos = 0, last = 0, gliding = false;
  const limit = dy => {
    const max = root.scrollHeight - innerHeight, t = performance.now(); let y = Math.min(max, Math.max(0, goal + dy));
    for (const s of sequences) {
      if (!s.active()) continue;
      const { start, len } = s.place(), seg = len / s.n, spot = v => v < start ? -1 : v >= start + len ? s.n : Math.floor((v - start) / seg);
      const a = spot(goal), b = spot(y);
      if (t < s.until && a >= 0 && a < s.n) return goal;             // this step is still being shown
      if (a === b) continue;
      const i = a + Math.sign(b - a); if (i < 0 || i >= s.n) continue; // leaving the section
      y = b > a ? Math.min(y, start + seg * (i + .55)) : Math.max(y, start + seg * (i + .45));
      if (b > a) y = Math.max(y, start + seg * i + 1); s.until = t + s.hold; break;
    }
    return y;
  };
  const glide = t => {
    if (goal === null) { gliding = false; return; }
    const dt = Math.min(50, Math.max(1, t - last)); last = t;
    pos += (goal - pos) * (1 - Math.exp(-dt / 80));
    if (Math.abs(goal - pos) < .5) { pos = goal; goal = null; }
    scrollTo({ top: pos, behavior: 'instant' }); requestAnimationFrame(glide);
  };
  const mouse = matchMedia('(hover:hover) and (pointer:fine)').matches && !still;
  const free = () => { goal = null; };
  addEventListener('wheel', e => {
    if (!mouse || e.ctrlKey || !e.cancelable || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const area = e.target.closest('textarea'); if (area && area.scrollHeight > area.clientHeight + 1) return;
    e.preventDefault();
    if (goal === null) pos = goal = scrollY;
    goal = limit(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1));
    if (!gliding) { gliding = true; last = performance.now(); requestAnimationFrame(glide); }
  }, { passive: false });
  for (const k of ['keydown', 'pointerdown', 'touchstart']) addEventListener(k, free, { passive: true, capture: true });
  const run = $('[data-seq]'), panels = [...run.querySelectorAll('.panels li')], rail = [...run.querySelectorAll('.rail button')];
  const steps = sequence(run, panels.length, i => { run.dataset.step = i; mark(panels, i); mark(rail, i); });
  rail.forEach((b, i) => b.addEventListener('click', () => steps.go(i)));

  const rows = all('.rows.pickable > li'), pics = all('.jour .shots img'), tour = $('[data-tour]'), pinned = () => getComputedStyle(tour.firstElementChild).position === 'sticky';
  const open = i => { mark(rows, i); mark(pics, i); rows.forEach((x, k) => x.querySelector('.tb').setAttribute('aria-expanded', k === i)); };
  const options = sequence(tour, rows.length, open, pinned, 420);
  rows.forEach((li, i) => li.querySelector('.tb').addEventListener('click', () => pinned() ? options.go(i) : open(i)));
  open(0);
  const tint = $('[data-tint]'), tinted = () => getComputedStyle(tint.firstElementChild).position === 'sticky';
  const colors = sequence(tint, 3, i => show(i), tinted, 760);
  const playSteps = steps.update, playTour = () => { options.update(); colors.update(); };
  // Get the step photos ready before their section is reached, so no change waits for a download
  const early = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; early.unobserve(e.target); e.target.querySelectorAll('img').forEach(m => { m.loading = 'eager'; m.decode?.().catch(() => {}); }); }), { rootMargin: '1800px 0px' });
  [tour, tint].forEach(x => early.observe(x));
  // Drawings and example screens play once, when they come into view
  const seenBy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seenBy.unobserve(e.target); } }), { threshold: .3 });
  all('[data-in]').forEach(x => { x.classList.add('wait'); seenBy.observe(x); });
  const drift = $('[data-drift]');
  const marks = all('[data-mark]').map(a => [a, $(a.dataset.mark)]).filter(x => x[1]);
  const onScroll = () => {
    const r = stage.getBoundingClientRect(); top.classList.toggle('lit', r.bottom < 90);
    want = clamp(-r.top / Math.max(1, r.height - innerHeight * (stage.matches('.pan') ? 0 : 1)));
    if (still) { stage.style.setProperty('--q', want > .02 ? 1 : 0); } else if (!ticking && now !== want) { ticking = true; requestAnimationFrame(paint); }
    playSteps(); playTour();
    if (!still) { const d = drift.getBoundingClientRect(); if (d.bottom > -200 && d.top < innerHeight + 200) drift.style.setProperty('--d', ((d.top + d.height / 2 - innerHeight / 2) / innerHeight).toFixed(4)); }
    let cur = null; for (const m of marks) if (m[1].getBoundingClientRect().top < innerHeight * .4) cur = m;
    if (cur && cur[1].getBoundingClientRect().bottom < innerHeight * .15) cur = null;
    if (scrollY + innerHeight > root.scrollHeight - 200) cur = marks[marks.length - 1];
    marks.forEach(m => m[0].classList.toggle('on', m === cur));
    const pill = $('.cap i'); if (pill) { pill.style.opacity = cur ? 1 : 0; if (cur) { pill.style.left = cur[0].offsetLeft + 'px'; pill.style.width = cur[0].offsetWidth + 'px'; } }
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // Menus
  const drops = all('.top details');
  drops.forEach(d => { d.querySelectorAll('a').forEach(a => a.addEventListener('click', () => d.open = false)); });
  addEventListener('click', e => drops.forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; drops.forEach(d => d.open = false); });

  // Back to top: appears at the footer, stays while scrolling back up, and goes away at the middle of the page
  const up = $('.up'), foot = $('footer');
  let upOn = false;
  const playUp = () => {
    const mid = (root.scrollHeight - innerHeight) / 2, atFoot = foot.getBoundingClientRect().top < innerHeight - 30;
    const on = atFoot || (upOn && scrollY > mid); if (on === upOn) return;
    upOn = on; up.classList.toggle('on', on); up.tabIndex = on ? 0 : -1;
  };
  addEventListener('scroll', playUp, { passive: true }); addEventListener('resize', playUp); playUp();
  up.addEventListener('click', () => { free(); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); $('.logo').focus({ preventScroll: true }); });

  // Dropdown that matches the other fields. The real select stays in the form and holds the value.
  const pickSelect = $('#f-size');
  {
    const opts = [...pickSelect.options], box = document.createElement('button'), text = document.createElement('span'), list = document.createElement('ul');
    let at = 0;
    box.type = 'button'; box.className = 'pickbox'; box.id = 'f-size-box'; text.id = 'f-size-text'; list.id = 'f-size-list'; list.className = 'options'; list.hidden = true;
    for (const [k, v] of Object.entries({ role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': list.id, 'aria-labelledby': 'l-size f-size-text' })) box.setAttribute(k, v);
    list.setAttribute('role', 'listbox'); list.setAttribute('aria-labelledby', 'l-size');
    box.append(text); box.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 14 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1.500 7 7.500 13 1.500"/></svg>');
    const items = opts.map((o, i) => { const li = document.createElement('li'); li.id = 'f-size-' + i; li.setAttribute('role', 'option'); li.textContent = o.text; list.append(li); return li; });
    const sync = () => { text.textContent = opts[pickSelect.selectedIndex].text; items.forEach((li, i) => li.setAttribute('aria-selected', i === pickSelect.selectedIndex)); };
    const move = i => { at = Math.min(items.length - 1, Math.max(0, i)); items.forEach((li, k) => li.classList.toggle('at', k === at)); box.setAttribute('aria-activedescendant', items[at].id); };
    const toggle = on => { list.hidden = !on; box.setAttribute('aria-expanded', on); if (on) { move(pickSelect.selectedIndex); list.scrollIntoView({ block: 'nearest' }); } else box.removeAttribute('aria-activedescendant'); };
    const choose = i => { pickSelect.selectedIndex = i; pickSelect.dispatchEvent(new Event('input', { bubbles: true })); sync(); toggle(false); box.focus(); };
    pickSelect.classList.add('native'); pickSelect.tabIndex = -1; pickSelect.setAttribute('aria-hidden', 'true');
    pickSelect.after(box, list); $('#l-size').htmlFor = box.id;
    box.addEventListener('click', () => toggle(list.hidden));
    box.addEventListener('blur', () => toggle(false));
    box.addEventListener('keydown', e => {
      const open = !list.hidden, k = e.key;
      if (k === 'Tab') return;
      if (k === 'Escape') { if (open) toggle(false); return; }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(k)) { e.preventDefault(); if (!open) return toggle(true); move(k === 'Home' ? 0 : k === 'End' ? items.length - 1 : at + (k === 'ArrowDown' ? 1 : -1)); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); open ? choose(at) : toggle(true); }
      else if (/^[a-z]$/i.test(k)) { const i = items.findIndex(li => li.textContent.toLowerCase().startsWith(k.toLowerCase())); if (i >= 0) { if (!open) toggle(true); move(i); } }
    });
    list.addEventListener('mousedown', e => e.preventDefault());
    items.forEach((li, i) => { li.addEventListener('mouseenter', () => move(i)); li.addEventListener('click', () => choose(i)); });
    pickSelect.addEventListener('change', sync); pickSelect.form.addEventListener('reset', () => setTimeout(sync)); sync();
  }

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
