/* Turns a tenant's two colors into the brand tokens in site.css and keeps text readable.
   White text always has at least 4.5:1 contrast on the main color: a color that is too light is darkened. */
const Brand = {
  rgb: h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  hex: c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''),
  mix: (a, b, t) => Brand.hex(Brand.rgb(a).map((v, i) => v + (Brand.rgb(b)[i] - v) * t)),
  lum: h => Brand.rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0),
  contrast(a, b) { const [x, y] = [Brand.lum(a), Brand.lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); },
  darkenTo(h, ratio) { let c = h; for (let t = 0; t <= 1 && Brand.contrast(c, '#ffffff') < ratio; t += .02) c = Brand.mix(h, '#000000', t); return c; },
  tokens(main, accent) {
    const brand = Brand.darkenTo(main, 4.5), ink = Brand.darkenTo(main, 12);
    return { '--brand': brand, '--accent': accent, '--accent-2': Brand.mix(accent, '#ffffff', .2), '--accent-3': Brand.mix(accent, '#000000', .18),
      '--on-accent': Brand.contrast(accent, '#ffffff') >= 4.5 ? '#ffffff' : '#14110a',
      '--l-ink': ink, '--l-pale': Brand.mix(brand, '#ffffff', .9), '--l-soft': Brand.darkenTo(Brand.mix(ink, '#ffffff', .3), 6), '--l-mute': Brand.darkenTo(Brand.mix(ink, '#ffffff', .45), 4) };
  },
  apply(el, main, accent) { for (const [k, v] of Object.entries(Brand.tokens(main, accent))) el.style.setProperty(k, v); }
};
