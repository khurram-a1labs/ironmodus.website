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
  // The network: who can see a machine. Each choice has its own colour, so the change is easy to follow.
  const SHARE = [
    { name: 'Private', note: 'Partners you select', color: '#22303c', sees: 2 },
    { name: 'Members only', note: 'Anyone in the network', color: '#15356b', sees: 3 },
    { name: 'Public', note: 'Everyone', color: '#5a2418', sees: 4 }
  ];
  const show = n => {
    const d = SHARE[n];
    $('.site').style.setProperty('--brand', d.color); $('.share [data-k=head]').textContent = d.name;
    all('.share li').forEach((li, i) => li.classList.toggle('yes', i < d.sees));
    all('.pick button').forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  };
  SHARE.forEach((d, i) => {
    const b = document.createElement('button'), c = document.createElement('span'); b.type = 'button'; c.textContent = d.note;
    b.append(d.name, c); b.addEventListener('click', () => tinted() ? colors.go(i) : show(i)); $('.pick').append(b);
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
  const options = sequence(tour, rows.length, open, pinned, 380);
  const choose = i => pinned() ? options.go(i) : open(i);
  rows.forEach((li, i) => li.querySelector('.tb').addEventListener('click', () => choose(i)));
  open(0);
  const tint = $('[data-tint]'), tinted = () => getComputedStyle(tint.firstElementChild).position === 'sticky';
  const colors = sequence(tint, 3, i => show(i), tinted, 800);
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
  up.addEventListener('click', () => { guided = -1e9; scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); $('.logo').focus({ preventScroll: true }); });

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
