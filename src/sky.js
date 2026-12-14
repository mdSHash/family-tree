// The garden around the tree: sky (day/night), sun or moon, stars, drifting clouds, a far tree line,
// the field with grass and flowering bushes, and a few butterflies. Pure SVG, redrawn on resize/theme.
function rnd(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
const f = n => n.toFixed(1);

export function isNight() { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); }

export function drawSky(svg) {
  const host = svg.parentElement, w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  const r = rnd('sky'), night = isNight(), H0 = Math.round(h - Math.max(110, h * .2));
  let o = `<defs>
    <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky1)"/><stop offset=".5" style="stop-color:var(--sky2)"/><stop offset="1" style="stop-color:var(--sky3)"/></linearGradient>
    <radialGradient id="sunG"><stop offset="0" stop-color="#fffdf2" stop-opacity=".95"/><stop offset=".1" stop-color="#fff5d6" stop-opacity=".7"/><stop offset=".4" stop-color="#fff2c8" stop-opacity=".22"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
    <linearGradient id="hazeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky3)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--sky3)" stop-opacity=".85"/></linearGradient>
    <linearGradient id="fieldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--fieldfar)"/><stop offset="1" style="stop-color:var(--fieldnear)"/></linearGradient>
    <filter id="cloudF" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
    <filter id="softF"><feGaussianBlur stdDeviation="1.4"/></filter>
    ${['#f6c6d4', '#fbf8f0', '#f3e2a0'].map((c, k) => `<g id="sb${k}">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 2.2).toFixed(2)}" cy="${(Math.sin(a * Math.PI / 180) * 2.2).toFixed(2)}" r="2" fill="${c}"/>`).join('')}<circle r="1.2" fill="#e9b83c"/></g>`).join('')}
  </defs><rect width="${w}" height="${h}" fill="url(#skyG)"/>`;
  if (night) {
    for (let i = 0; i < 150; i++) o += `<circle class="star${i % 9 ? '' : ' twinkle'}" cx="${f(r() * w)}" cy="${f(r() * H0 * .92)}" r="${f(.35 + r() * .85)}" opacity="${f(.3 + r() * .65)}" style="animation-delay:${f(-r() * 4)}s"/>`;
    const mx = w * .82, my = h * .14;
    o += `<circle cx="${f(mx)}" cy="${f(my)}" r="${f(Math.min(w, h) * .22)}" fill="url(#sunG)" opacity=".12"/><circle cx="${f(mx)}" cy="${f(my)}" r="14" fill="#efeada"/><circle cx="${f(mx + 6)}" cy="${f(my - 4)}" r="12.5" fill="var(--sky1)" opacity=".9"/>`;
  } else {
    o += `<circle cx="${f(w * .82)}" cy="${f(h * .12)}" r="${f(Math.max(w, h) * .42)}" fill="url(#sunG)"/><circle cx="${f(w * .82)}" cy="${f(h * .12)}" r="16" fill="#fff6cf" opacity=".95"/>`;
  }
  for (let i = 0; i < 5; i++) {
    const y = 40 + r() * H0 * .42, s = .6 + r() * .9, dur = 240 + r() * 220;
    let e = ''; for (let k = 0; k < 6; k++) e += `<ellipse cx="${f((r() - .5) * 240)}" cy="${f((r() - .5) * 20)}" rx="${f(60 + r() * 120)}" ry="${f(14 + r() * 14)}"/>`;
    o += `<g class="drift" style="animation-duration:${f(dur)}s;animation-delay:${f(-r() * dur)}s"><g class="cloud" filter="url(#cloudF)" transform="translate(0 ${f(y)}) scale(${f(s)})">${e}</g></g>`;
  }
  // far tree line + haze, then the field
  let tl = `M0 ${H0}`;
  for (let x = 0; x <= w + 8; x += 5) { const y = H0 - 6 - (Math.sin(x * .045) + Math.sin(x * .013 + 1) * 1.6 + Math.sin(x * .17) * .5 + 1.8) * 5 - r() * 4; tl += `L${x} ${f(y)}`; }
  tl += `L${w} ${H0 + 2}L0 ${H0 + 2}Z`;
  let blades = '';
  for (let x = 0; x < w; x += 2.6) { const b = h - r() * 12, ht = 8 + r() * 16, lean = (r() - .5) * 6; blades += `M${f(x)} ${f(b + 4)}q${f(lean * .3)} ${f(-ht * .6)} ${f(lean)} ${f(-ht)}`; }
  const bush = (cx, by, sz, flowers) => {
    let a = '', b = '', c = '', fl = '';
    for (let i = 0; i < 9; i++) a += `<circle cx="${f(cx + (r() - .5) * sz * 2)}" cy="${f(by - sz * .45 + (r() - .5) * sz * .5)}" r="${f(sz * (.32 + r() * .22))}"/>`;
    for (let i = 0; i < 6; i++) b += `<circle cx="${f(cx - sz * .1 + (r() - .5) * sz * 1.6)}" cy="${f(by - sz * .7 + (r() - .5) * sz * .4)}" r="${f(sz * (.22 + r() * .16))}"/>`;
    for (let i = 0; i < 4; i++) c += `<circle cx="${f(cx - sz * .3 + (r() - .5) * sz)}" cy="${f(by - sz * .95 + (r() - .5) * sz * .3)}" r="${f(sz * (.1 + r() * .1))}"/>`;
    if (flowers) for (let i = 0; i < Math.round(sz / 6); i++) fl += `<use href="#sb${i % 3}" x="${f(cx + (r() - .5) * sz * 1.8)}" y="${f(by - sz * .6 + (r() - .5) * sz * .8)}"/>`;
    return `<ellipse cx="${f(cx)}" cy="${f(by)}" rx="${f(sz * 1.2)}" ry="${f(sz * .18)}" fill="#000" opacity=".16" filter="url(#softF)"/><g fill="var(--fol1)">${a}</g><g fill="var(--fol2)">${b}</g><g fill="var(--fol3)">${c}</g>${fl}`;
  };
  let bushes = '';
  for (let i = 0; i < 7; i++) bushes += bush(r() * w, H0 + 6 + r() * 10, 7 + r() * 7, false);
  bushes += bush(w * .05, h - 4, Math.min(70, w * .07), true) + bush(w * .2, h + 6, Math.min(42, w * .045), true);
  bushes += bush(w * .95, h - 2, Math.min(78, w * .075), true) + bush(w * .8, h + 4, Math.min(36, w * .04), false);
  o += `<g class="land"><path d="${tl}" fill="var(--treeline)" filter="url(#softF)"/><rect x="0" y="${H0 - 56}" width="${w}" height="58" fill="url(#hazeG)"/>
    <rect x="0" y="${H0}" width="${w}" height="${h - H0}" fill="url(#fieldG)"/>${bushes}
    <path d="${blades}" fill="none" stroke="var(--grass3)" stroke-width="1" stroke-linecap="round" opacity=".55"/></g>`;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.classList.toggle('night', night); svg.innerHTML = o;
}

/* ---------- butterflies ---------- */
const FLY = [['#e9963f', '#b9612a'], ['#f4efe2', '#cfc6b2'], ['#78aee6', '#3f78b8'], ['#f1cf55', '#c99f2e'], ['#e6a0bf', '#c06a92']];
export function startFlyers(svg, isOn) {
  const r = rnd('flutter'); let o = '';
  const flies = FLY.map(() => ({ ax: .18 + r() * .2, ay: .1 + r() * .12, w1: .00019 + r() * .00016, w2: .00031 + r() * .00022, p1: r() * 6, p2: r() * 6, cx: .2 + r() * .6, cy: .25 + r() * .4, s: .8 + r() * .5 }));
  FLY.forEach((c, i) => {
    const wing = `<path d="M0 0C-5-11-17-12-15-3C-14 2-7 3 0 0Z" fill="${c[0]}"/><path d="M0 0C-4 5-11 10-8 12C-4 13-1 6 0 0Z" fill="${c[1]}"/><circle cx="-10" cy="-4" r="1.6" fill="#fff" opacity=".7"/>`;
    o += `<g id="fly${i}"><g class="flap" style="animation-duration:${(.14 + i * .015).toFixed(3)}s">${wing}<g transform="scale(-1 1)">${wing}</g></g><ellipse rx="1.1" ry="5.5" fill="#2b2119"/></g>`;
  });
  svg.innerHTML = o;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const els = FLY.map((_, i) => svg.querySelector('#fly' + i));
  const tick = now => {
    const on = isOn(); svg.classList.toggle('off', !on);
    if (on && !document.hidden) {
      const w = svg.clientWidth, h = svg.clientHeight, t = reduce.matches ? 0 : now;
      flies.forEach((q, i) => {
        const x = w * (q.cx + q.ax * Math.sin(t * q.w1 + q.p1) + q.ax * .3 * Math.sin(t * q.w1 * 3.1 + q.p2));
        const y = h * (q.cy + q.ay * Math.sin(t * q.w2 + q.p2) + .03 * Math.sin(t * .004 + q.p1));
        const dx = Math.cos(t * q.w1 + q.p1) * q.w1 * 1e4, tilt = Math.max(-35, Math.min(35, dx * 9));
        els[i]?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${q.s.toFixed(2)})`);
      });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
