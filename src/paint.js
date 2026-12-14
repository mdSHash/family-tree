// "شجرة" view: a painted tree. Trunk at the eldest ancestor, a tapered bark branch grows to every child,
// a leafy crown with blossoms sits behind every person, and each person is a pill card on the crown.
const f1 = n => n.toFixed(1);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function rnd(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
const mctx = document.createElement('canvas').getContext('2d');
function fit(text, max, font) { mctx.font = font; let t = String(text || ''); if (mctx.measureText(t).width <= max) return t;
  while (t.length > 2 && mctx.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; }
const FF = '"Readex Pro","Segoe UI",Tahoma,sans-serif';

export const PILL = { W: 176, H: 54, GAP: 12, SY: 168 };

export function layoutPainted(forest, P, colors) {
  const { W: CW, H: CH, GAP, SY } = PILL, HG = 26, TG = 220, IND = 34, RS = CH + 16, STK = 4;
  const unitW = n => n.ref ? CW : CW + n.spouses.length * (CW + GAP);
  // brothers and sisters without children climb a stem together (up to 4 per stem) instead of one long row
  const leafy = c => c.ref || !c.children.length;
  const group = n => { const ch = n.children, lv = ch.filter(leafy); if (lv.length < 2 || (lv.length === 2 && lv.length === ch.length)) return ch.map(c => ({ c }));
    const cols = Math.ceil(lv.length / STK), rows = Math.ceil(lv.length / cols), out = []; let put = false;
    for (const c of ch) { if (!leafy(c)) out.push({ c }); else if (!put) { out.push({ stack: lv, cols, rows }); put = true; } } return out; };
  const measure = n => { const uw = unitW(n); if (n.ref || !n.children.length) return (n.w = uw);
    n.items = group(n);
    for (const it of n.items) { if (it.c) { it.w = measure(it.c); continue; } it.stack.forEach(measure); it.colW = [];
      for (let j = 0; j < it.cols; j++) it.colW.push(Math.max(...it.stack.slice(j * it.rows, (j + 1) * it.rows).map(c => c.w)));
      it.w = it.colW.reduce((a, w) => a + IND + w, 0) + HG * (it.cols - 1); }
    n.cw = n.items.reduce((s, it) => s + it.w, 0) + HG * (n.items.length - 1); return (n.w = Math.max(uw, n.cw)); };
  const place = (n, x) => { n.ux = x + (n.w - unitW(n)) / 2; if (n.ref || !n.children.length) return;
    let cx = x + (n.w - n.cw) / 2;
    for (const it of n.items) {
      if (it.c) { it.c.lift = 0; it.c.stem = null; place(it.c, cx); cx += it.w + HG; continue; }
      let sx = cx; for (let j = 0; j < it.cols; j++) { const x0 = sx + IND; it.stack.slice(j * it.rows, (j + 1) * it.rows).forEach((c, i) => { place(c, x0); c.lift = i * RS; c.stem = x0 - IND / 2; }); sx += IND + it.colW[j] + HG; }
      cx += it.w + HG; } };
  let x = 0; for (const t of forest) { t.lift = 0; t.stem = null; measure(t); place(t, x); x += t.w + TG; }
  let maxD = 0, maxUp = 0; const md = n => { maxD = Math.max(maxD, n.depth); maxUp = Math.max(maxUp, n.depth * SY + (n.lift || 0)); if (!n.ref) n.children.forEach(md); }; forest.forEach(md);
  const padX = 90, top = 110, bottom = 170;
  const W = Math.max(x - TG, CW) + padX * 2, H = top + maxUp + CH + bottom;
  const base = top + CH / 2 + maxUp;
  // RTL: eldest on the right, so mirror x
  const X = px => W - padX - px;
  const nodes = [], branches = [], trunks = [];
  const walk = (n, parent) => {
    const own = X(n.ux + CW / 2), y = base - n.depth * SY - (n.lift || 0), col = colors.get(n.id);
    nodes.push({ id: n.id, x: own, y, kind: n.ref ? 'ref' : 'p', depth: n.depth, color: col, folded: n.folded || 0, kids: n.kids || 0 });
    if (!n.ref) n.spouses.forEach((s, i) => nodes.push({ id: s.id, x: X(n.ux + CW / 2 + (i + 1) * (CW + GAP)), y, kind: s.dup ? 'dup' : 'sp', depth: n.depth, color: colors.get(s.id) || col, of: n.id }));
    if (parent) branches.push(n.stem != null
      ? { a: parent.id, b: n.id, ax: parent.x, ay: parent.y, cx: X(n.stem), cy: y, d: n.depth, stem: true }
      : { a: parent.id, b: n.id, ax: parent.x, ay: parent.y, cx: own, cy: y + CH / 2, d: n.depth });
    if (n.depth === 0) trunks.push({ id: n.id, x: own, y });
    if (!n.ref) for (const c of n.children) walk(c, { id: n.id, x: n.spouses.length ? (own + X(n.ux + CW / 2 + (CW + GAP))) / 2 : own, y });
  };
  forest.forEach(t => walk(t, null));
  const pos = new Map(); for (const n of nodes) if (n.kind === 'p' || (n.kind === 'sp' && !pos.has(n.id))) pos.set(n.id, n);
  return { style: 'painted', nodes, branches, trunks, W, H, maxD, gy: H - 60, pos };
}

const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function taper(a, b, c, d, wa, wb) {   // a filled branch that narrows from wa to wb
  const L = [], R = [], n = 18;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = bez(a, b, c, d, t), p1 = bez(a, b, c, d, Math.max(0, t - .01)), p2 = bez(a, b, c, d, Math.min(1, t + .01));
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, hw = (wa + (wb - wa) * t) / 2;
    L.push(f1(p[0] + nx * hw) + ' ' + f1(p[1] + ny * hw)); R.push(f1(p[0] - nx * hw) + ' ' + f1(p[1] - ny * hw));
  }
  return `M${L.join('L')}L${R.reverse().join('L')}Z`;
}

export function renderPainted(sc, { P, img, yearsTxt, nameOf, sel, hl, fresh, canFold }) {
  const { W: CW, H: CH, GAP, SY } = PILL, FW = CW;
  const { W, H, gy } = sc;
  const w0 = Math.min(40, 22 + sc.maxD * 4);
  let ground = '', trunkSvg = '', br = '', fA = '', fB = '', fC = '', blos = '', cards = '', masks = '';
  for (const t of sc.trunks) {
    const rx = t.x, base = t.y, mr = Math.min(W / 2.2, 280);
    ground += `<ellipse cx="${f1(rx)}" cy="${gy + 14}" rx="${f1(mr)}" ry="26" fill="url(#shadowG)"/><ellipse cx="${f1(rx)}" cy="${gy + 10}" rx="${f1(mr * .8)}" ry="16" class="mound"/>`;
    for (const [s, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      const len = k ? 36 : 82, dy = k ? 26 : 16, wa = k ? 10 : 14;
      trunkSvg += `<path class="bark" d="${taper([rx + s * 3, gy + 4], [rx + s * len * .5, gy + dy * .6], [rx + s * len * .8, gy + dy], [rx + s * len, gy + dy + 2], wa, 3)}"/>`;
    }
    const tA = [rx, gy + 8], tB = [rx - 8, gy - (gy - base) * .35], tC = [rx + 6, base + (gy - base) * .3], tD = [rx, base];
    trunkSvg += `<path class="bark" d="${taper(tA, tB, tC, tD, w0 * 2.1, w0 * .95)}"/>`;
    trunkSvg += `<path class="bkl" d="M${f1(rx - w0 * .25)} ${gy - 4}C${f1(rx - w0 * .4)} ${gy - 40} ${f1(rx - w0 * .1)} ${base + 50} ${f1(rx - w0 * .2)} ${base + 10}M${f1(rx + w0 * .22)} ${gy - 10}C${f1(rx + w0 * .32)} ${gy - 50} ${f1(rx + w0 * .12)} ${base + 60} ${f1(rx + w0 * .18)} ${base + 18}"/>`;
    trunkSvg += `<path class="bhl" stroke-width="${f1(w0 * .22)}" d="M${f1(rx - w0 * .55)} ${gy - 8}C${f1(rx - w0 * .62)} ${gy - 40} ${f1(rx - w0 * .3)} ${base + 40} ${f1(rx - w0 * .35)} ${base + 6}"/>`;
  }
  for (const b of sc.branches) {
    const d = b.d, wa = Math.max(7, w0 * .95 - (d - 1) * 8), wb = Math.max(4, wa * .55);
    const A = [b.ax, b.ay], B = [b.ax, b.ay - SY * .45], C = [b.cx, b.stem ? Math.max(b.cy + 30, b.ay - SY * .9) : b.cy + SY * .4], D = [b.cx, b.cy];
    const mid = `M${f1(A[0])} ${f1(A[1])}C${f1(B[0])} ${f1(B[1])} ${f1(C[0])} ${f1(C[1])} ${f1(D[0])} ${f1(D[1])}`;
    const on = hl.size && hl.has(b.a) && hl.has(b.b);
    let g = `<path class="bark${on ? ' on' : ''}" d="${taper(A, B, C, D, wa, wb)}"/><path class="bhl" stroke-width="${f1(Math.max(1.5, wa * .16))}" d="${mid}" transform="translate(${f1(-wa * .18)} 0)"/>`;
    if (fresh.has(b.b)) { const id = 'gm' + esc(b.b); masks += `<mask id="${id}" maskUnits="userSpaceOnUse"><path class="grow" pathLength="1" d="${mid}" stroke="#fff" fill="none" stroke-width="${f1(wa * 2.4)}" stroke-linecap="round"/></mask>`; g = `<g mask="url(#${id})">${g}</g>`; }
    br += g;
  }
  // crowns behind every person above the trunk
  const byOwner = new Map(); for (const n of sc.nodes) { const k = n.kind === 'sp' || n.kind === 'dup' ? n.of : n.id; if (!byOwner.has(k)) byOwner.set(k, []); byOwner.get(k).push(n); }
  for (const n of sc.nodes) {
    if (n.kind !== 'p' && n.kind !== 'ref') continue;
    if (n.depth === 0) continue;
    const r = rnd('f' + n.id), xs = (byOwner.get(n.id) || [n]).map(m => m.x), y = n.y, pop = fresh.has(n.id) ? ' class="pop"' : '';
    const dead = P(n.id)?.deceased;
    let a = '', b = '', c = '', fl = '';
    for (const x of xs) {
      for (let i = 0; i < 9; i++) a += `<circle cx="${f1(x + (r() - .5) * FW * 1.25)}" cy="${f1(y - 2 + (r() - .5) * FW * .55)}" r="${f1(FW * (.17 + r() * .13))}"/>`;
      for (let i = 0; i < 7; i++) b += `<circle cx="${f1(x - FW * .05 + (r() - .5) * FW)}" cy="${f1(y - 18 + (r() - .5) * FW * .42)}" r="${f1(FW * (.13 + r() * .1))}"/>`;
      for (let i = 0; i < 5; i++) c += `<circle cx="${f1(x - FW * .2 + (r() - .5) * FW * .7)}" cy="${f1(y - FW * .3 + (r() - .5) * 18)}" r="${f1(FW * (.06 + r() * .07))}"/>`;
      if (!dead) for (let i = 0; i < 7; i++) fl += `<use href="#bl${i % 3}" x="${f1(x + (r() - .5) * FW * 1.2)}" y="${f1(y - 14 + (r() - .5) * FW * .6)}"/>`;
    }
    fA += `<g${pop}${dead ? ' opacity=".9"' : ''}>${a}</g>`; fB += `<g${pop}>${b}</g>`; fC += `<g${pop}>${c}</g>`; blos += `<g${pop}>${fl}</g>`;
  }
  // pills
  const nameF = `600 14.5px ${FF}`, subF = `400 12px ${FF}`;
  for (const [owner, list] of byOwner) {
    list.sort((p, q) => q.x - p.x);
    for (let i = 0; i + 1 < list.length; i++) { const a = list[i], b = list[i + 1]; cards += `<line class="tie" x1="${f1(a.x - CW / 2 + 2)}" y1="${f1(a.y)}" x2="${f1(b.x + CW / 2 - 2)}" y2="${f1(b.y)}"/>`; }
  }
  for (const n of sc.nodes) {
    const p = P(n.id); if (!p) continue;
    const R = n.x + CW / 2, L = n.x - CW / 2, y = n.y, sub = yearsTxt(p), ghost = n.kind === 'ref' || n.kind === 'dup';
    const cls = ['pill', p.gender === 'f' ? 'f' : 'm', p.deceased ? 'dec' : '', sel === n.id ? 'sel' : '', hl.has(n.id) ? 'hl' : '', ghost ? 'ghost' : '', fresh.has(n.id) ? 'pop' : ''].join(' ');
    const ax = R - 27, cid = 'pc' + esc(n.id) + n.kind;
    const nm = fit(nameOf(p), CW - 62, nameF);
    const fold = n.kids && canFold ? `<g class="fold" data-fold="${esc(n.id)}" transform="translate(${f1(L + 2)} ${f1(y - CH / 2 + 2)})"><circle r="13"/><text>${n.folded ? '+' + Number(n.folded).toLocaleString('ar-EG') : '−'}</text></g>` : '';
    cards += `<g class="${cls}" data-id="${esc(n.id)}" style="--c:${n.color}">
      <rect class="pc" x="${f1(L)}" y="${f1(y - CH / 2)}" width="${CW}" height="${CH}" rx="${CH / 2}"/>
      <clipPath id="${cid}"><circle cx="${f1(ax)}" cy="${f1(y)}" r="20"/></clipPath>
      <image href="${esc(img(p))}" x="${f1(ax - 20)}" y="${f1(y - 20)}" width="40" height="40" clip-path="url(#${cid})" preserveAspectRatio="xMidYMid slice"/>
      <circle class="pr" cx="${f1(ax)}" cy="${f1(y)}" r="21"/>
      <text class="pn" x="${f1(R - 54)}" y="${f1(sub ? y - 2 : y + 5)}">${esc(nm)}</text>
      ${sub ? `<text class="ps" x="${f1(R - 54)}" y="${f1(y + 15)}">${esc(fit(sub, CW - 62, subF))}</text>` : ''}${fold}</g>`;
  }
  const petal = (c, k) => `<g id="bl${k}">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 2.4).toFixed(2)}" cy="${(Math.sin(a * Math.PI / 180) * 2.4).toFixed(2)}" r="2.2" fill="${c}"/>`).join('')}<circle r="1.35" fill="#e9b83c"/></g>`;
  const defs = `<defs>${masks}${petal('#f6c6d4', 0)}${petal('#fbf8f0', 1)}${petal('#f3e2a0', 2)}
    <radialGradient id="shadowG"><stop offset="0" stop-color="#000" stop-opacity=".36"/><stop offset=".6" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="barkG" x1="0" x2="1"><stop offset="0" style="stop-color:var(--barkdk)"/><stop offset=".42" style="stop-color:var(--bark)"/><stop offset=".62" style="stop-color:var(--bark)"/><stop offset="1" style="stop-color:var(--barkdk)"/></linearGradient></defs>`;
  return defs + `<g class="gnd">${ground}</g><g>${trunkSvg}</g><g class="folA">${fA}</g><g>${br}</g><g class="folB">${fB}</g><g class="folC">${fC}</g><g class="blos">${blos}</g>` + cards;
}
