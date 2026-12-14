// "٣D" view: the family as a real tree in a garden. The eldest ancestor is the trunk; each child grows a
// bark branch outwards and upwards; every person has a leafy crown with blossoms and a name tag that
// floats over it. Drag to walk around it, pinch or wheel to zoom. Leaves and blossoms are instanced, so a
// family of a few hundred people stays smooth on a phone.
import * as THREE from 'three';

function rnd(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)').matches;

const TEX = {};
function canvasTex(key, size, draw) {
  if (key in TEX) return TEX[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); if (!x) return (TEX[key] = null);
  draw(x, size, rnd(key)); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (TEX[key] = t);
}
const barkTex = along => canvasTex('bark' + along, 256, (x, n, r) => {
  x.fillStyle = '#d9d1c8'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,250,240' : '40,30,22'},${(r() * .12).toFixed(3)})`; x.fillRect(r() * n, r() * n, 2 + r() * 3, 2 + r() * 3); }
  for (let i = 0; i < 46; i++) { const p = r() * n, w = 1 + r() * 3.5; x.strokeStyle = `rgba(38,28,20,${(.25 + r() * .45).toFixed(2)})`; x.lineWidth = w; x.beginPath();
    for (let k = 0; k <= n; k += 8) { const q = p + Math.sin(k * .05 + i) * 3 + (r() - .5) * 2; along === 'x' ? x.lineTo(k, q) : x.lineTo(q, k); } x.stroke(); }
});
const leafTex = () => canvasTex('leaves', 256, (x, n, r) => {
  x.fillStyle = '#7f8c74'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 1500; i++) { const l = 150 + r() * 105, g = Math.min(255, l + 12); x.fillStyle = `rgb(${Math.round(l * .92)},${Math.round(g)},${Math.round(l * .85)})`;
    x.save(); x.translate(r() * n, r() * n); x.rotate(r() * Math.PI * 2); x.beginPath(); x.ellipse(0, 0, 3 + r() * 4, 1.6 + r() * 2, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
});
const grassTex = () => canvasTex('grass', 256, (x, n, r) => {
  x.fillStyle = '#c9cdb9'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) { const l = 150 + r() * 100; x.strokeStyle = `rgba(${Math.round(l * .9)},${Math.round(l)},${Math.round(l * .78)},.9)`;
    x.lineWidth = .8 + r(); const px = r() * n, py = r() * n; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 4, py - 4 - r() * 7); x.stroke(); }
});
const wingTex = () => canvasTex('wing', 64, (x, n) => {
  x.clearRect(0, 0, n, n); x.fillStyle = '#fff';
  x.beginPath(); x.moveTo(0, n * .5); x.bezierCurveTo(n * .2, n * .02, n * .95, n * .02, n * .92, n * .38); x.bezierCurveTo(n * .9, n * .55, n * .5, n * .52, 0, n * .5); x.fill();
  x.beginPath(); x.moveTo(0, n * .5); x.bezierCurveTo(n * .3, n * .62, n * .72, n * .98, n * .55, n * .95); x.bezierCurveTo(n * .3, n * .92, n * .1, n * .7, 0, n * .5); x.fill();
  x.fillStyle = 'rgba(40,25,15,.45)'; x.beginPath(); x.arc(n * .7, n * .28, n * .07, 0, 7); x.fill();
});
const texRep = (t, a, b) => { if (!t) return null; const c = t.clone(); c.needsUpdate = true; c.repeat.set(a, b); return c; };
function leafBlob(s, seed) {
  const geo = new THREE.SphereGeometry(s, 16, 12), p = geo.attributes.position, v = new THREE.Vector3(), r = rnd(seed);
  const a = r() * 6, b = r() * 6, c = r() * 6;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const k = 1 + .16 * Math.sin(n.x * 4.1 + a) * Math.cos(n.y * 3.7 + b) + .1 * Math.sin(n.z * 6.3 + c) + .06 * Math.sin((n.x + n.y + n.z) * 11);
    v.multiplyScalar(k); v.y *= .82; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
function taperTube(geo, curve, tub, rad, end) {
  const pos = geo.attributes.position, c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= tub; i++) { curve.getPointAt(i / tub, c); const k = 1 - (1 - end) * (i / tub);
    for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; p.fromBufferAttribute(pos, n).sub(c).multiplyScalar(k).add(c); pos.setXYZ(n, p.x, p.y, p.z); } }
  pos.needsUpdate = true; geo.computeVertexNormals(); return geo;
}
function fadeOut(mat, r0, r1) {
  mat.transparent = true; mat.depthWrite = false;
  mat.onBeforeCompile = sh => {
    sh.uniforms.fadeR = { value: new THREE.Vector2(r0, r1) };
    sh.vertexShader = 'varying vec3 vFadeW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFadeW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec2 fadeR;\nvarying vec3 vFadeW;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(fadeR.x, fadeR.y, length(vFadeW.xz));');
  };
  mat.customProgramCacheKey = () => 'fade' + r0.toFixed(0) + '_' + r1.toFixed(0);
}
let BG = null;
const blossomGeo = () => BG || (BG = (() => { const sh = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, rr = i % 2 ? 1.6 : 4.2; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ShapeGeometry(sh); })());

export class Garden {
  constructor(host, labels, { onPick, img, nameOf, yearsOf }) {
    this.host = host; this.labels = labels; this.onPick = onPick; this.img = img; this.nameOf = nameOf; this.yearsOf = yearsOf;
    const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(coarse ? 1.75 : 2, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const cv = this.canvas = renderer.domElement; cv.className = 'gl3d'; host.appendChild(cv);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(38, 1, 1, 12000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, .95); this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, .9); sun.position.set(420, 900, 520); sun.castShadow = true;
    sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); sun.shadow.bias = -.0006;
    this.scene.add(sun);
    this.group = new THREE.Group(); this.scene.add(this.group);
    Object.assign(this, { nodes: {}, key: '', sizeKey: '', theta: .7, phi: 1.2, dist: 1200, target: new THREE.Vector3(0, 300, 0),
      g: { theta: .7, phi: 1.2, dist: 1200, target: new THREE.Vector3(0, 300, 0) }, idle: 0, fit: 1200, fitY: 300, running: false, sel: null, hits: new Set(), paused: false });
    this.bindControls(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
    this.probe = document.createElement('i'); this.probe.style.display = 'none'; document.body.append(this.probe);
    labels.addEventListener('click', e => { const b = e.target.closest('.tag3'); if (b) this.onPick(b.dataset.id); });
  }
  col(v) { this.probe.style.color = `var(${v})`; return new THREE.Color(getComputedStyle(this.probe).color); }
  resize() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  bindControls() {
    const cv = this.canvas, pts = new Map(); let pinch = 0, moved = false, ox = 0, oy = 0;
    const zoom = f => { this.g.dist = Math.min(this.fit * 2.6, Math.max(this.fit * .12, this.g.dist * f)); };
    this.zoomBy = f => { zoom(1 / f); this.idle = performance.now(); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = false; ox = e.clientX; oy = e.clientY; } cv.classList.add('drag'); this.idle = performance.now(); });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (Math.hypot(e.clientX - ox, e.clientY - oy) > 6) moved = true;
      if (pts.size === 1) { this.g.theta -= (e.clientX - p.x) * .008; this.g.phi = Math.min(1.5, Math.max(.25, this.g.phi - (e.clientY - p.y) * .006)); }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { moved = true; const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / d); pinch = d; }
      this.idle = performance.now();
    });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0; if (!pts.size) { cv.classList.remove('drag'); if (!moved && e.type === 'pointerup') this.onPick(null); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); this.idle = performance.now(); }, { passive: false });
    this.pts = pts;
  }
  dispose3() {
    const keep = new Set(Object.values(TEX).filter(Boolean)), shared = new Set([BG]);
    this.group.traverse(o => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); const m = o.material; if (!m || !m.dispose) return;
      for (const k of ['map', 'bumpMap']) if (m[k] && !keep.has(m[k])) m[k].dispose(); m.dispose(); });
    this.group.clear();
  }
  setData({ forest, P, people, night }) {
    this.P = P;
    const key = JSON.stringify(forest, (k, v) => k === 'w' || k === 'cw' || k === 'ux' || k === 'y' || k === 'ang' || k === '_x' || k === '_y' || k === '_a' ? undefined : v) + (night ? 'n' : 'd') + people;
    if (key !== this.key) { this.key = key; this.build(forest, night); }
    this.refreshTags();
  }
  build(forest, night) {
    this.dispose3(); this.nodes = {};
    const g = this.group, now = performance.now();
    const bt = texRep(barkTex('x'), 3, 1), tt = texRep(barkTex('y'), 2, 1.5), lt = texRep(leafTex(), 3, 2);
    const bark = new THREE.MeshStandardMaterial({ color: this.col('--bark'), roughness: 1, map: bt, bumpMap: bt, bumpScale: 2.2 });
    const barkTrunk = new THREE.MeshStandardMaterial({ color: this.col('--bark'), roughness: 1, map: tt, bumpMap: tt, bumpScale: 3 });
    const leafMats = ['--fol1', '--fol2', '--fol3'].map(c => new THREE.MeshStandardMaterial({ color: this.col(c).multiplyScalar((lt ? 1.35 : 1) * (night ? 1.25 : 1)), roughness: .9, map: lt, bumpMap: lt, bumpScale: 2.5 }));
    const sageMat = new THREE.MeshStandardMaterial({ color: this.col('--sage'), roughness: .95 });
    const blMats = ['#f6c6d4', '#fbf8f0', '#f3e2a0'].map(c => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), side: THREE.DoubleSide, roughness: .6 }));
    // night is moonlit: a cool, fairly bright sky light and a silver key light, so the tree still reads clearly
    this.hemi.color = new THREE.Color(night ? 0xb9c9ee : 0xffffff); this.hemi.groundColor = this.col('--grass1');
    this.hemi.intensity = night ? 1.05 : .95; this.sun.intensity = night ? .8 : .9;
    this.sun.color = new THREE.Color(night ? 0xd2ddf5 : 0xffffff);
    const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    // Each family is a real tree: a trunk, then the family opens into a round crown. Childless people
    // (the leaves) are spread along a gentle spiral over a dome, in family order so brothers and sisters
    // stay together; everyone else sits in the direction of their own descendants, one shell per generation.
    const TH = 200, wR = d => Math.max(3, 16 - d * 2.6);
    const blobVariants = [0, 1, 2, 3, 4, 5].map(i => leafBlob(30, 'blob' + i));
    const inst = [];
    const addInst = (geo, mat, m4) => { let e = inst.find(x => x.geo === geo && x.mat === mat); if (!e) { e = { geo, mat, list: [] }; inst.push(e); } e.list.push(m4); };
    const dummy = new THREE.Object3D(), upv = new THREE.Vector3();
    const plans = forest.map(t => {
      const leaves = []; let maxD = 0;
      (function w(n) { maxD = Math.max(maxD, n.depth); if (n.ref || !n.children.length) leaves.push(n); else n.children.forEach(w); })(t);
      const N = Math.max(1, leaves.length), R = Math.max(260, 235 * Math.sqrt(N / 5.1)), SH = Math.max(105, R / Math.max(1, maxD));
      return { t, leaves, maxD, N, R, SH };
    });
    let gR = 420, xCursor = 0, maxTop = 0, maxR = 0;
    plans.forEach((T, ti) => {
      const ox = ti === 0 ? 0 : (xCursor += (plans[ti - 1].R + T.R + 260)) * (ti % 2 ? 1 : -1);
      const turns = Math.max(1, Math.sqrt(T.N) / 1.7), dir = new Map();
      T.leaves.forEach((n, i) => { const t = (i + .5) / T.N, y = .96 - .8 * t, rxy = Math.sqrt(1 - y * y), az = 2 * Math.PI * turns * t;
        dir.set(n, new THREE.Vector3(rxy * Math.sin(az), y, rxy * Math.cos(az))); });
      (function avg(n) { if (dir.has(n)) return dir.get(n); const v = new THREE.Vector3(); n.children.forEach(c => v.add(avg(c))); if (v.lengthSq() < 1e-6) v.set(0, 1, 0); v.normalize(); dir.set(n, v); return v; })(T.t);
      const top = new THREE.Vector3(ox, TH, 0);
      const Pp = n => top.clone().addScaledVector(dir.get(n), n.depth * T.SH);
      gR = Math.max(gR, T.R + 380); maxTop = Math.max(maxTop, TH + T.R); maxR = Math.max(maxR, T.R);
      const w0 = wR(0) * 1.5;
      const trunk = mesh(new THREE.CylinderGeometry(w0, w0 * 1.8, TH, 18, 6), barkTrunk); trunk.position.set(ox, TH / 2, 0);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, r = rnd(T.t.id + 'root' + i);
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(ox, 22, 0), new THREE.Vector3(ox + Math.sin(a) * 40, 4, Math.cos(a) * 40), new THREE.Vector3(ox + Math.sin(a) * (80 + r() * 60), -4, Math.cos(a) * (80 + r() * 60)));
        mesh(new THREE.TubeGeometry(c, 10, 7 - i % 2 * 2, 6), bark); }
      const walk = (n, parent) => {
        const C = Pp(n), r = rnd(n.id), p = this.P(n.id);
        if (parent) {
          const A = parent.C, w = wR(n.depth - 1) * .85, d = C.clone().sub(A);
          const curve = new THREE.CubicBezierCurve3(A, A.clone().addScaledVector(d, .3).add(new THREE.Vector3(0, T.SH * .35, 0)), C.clone().addScaledVector(d, -.28), C);
          mesh(taperTube(new THREE.TubeGeometry(curve, 20, w * 1.25, 7), curve, 20, 7, .5), bark);
          const knot = mesh(new THREE.SphereGeometry(w * 1.08, 10, 8), bark); knot.position.copy(C);
        }
        if (n.depth > 0) {
          const k = 4 + Math.floor(r() * 3) + Math.min(2, n.ref ? 0 : n.spouses.length);
          for (let i = 0; i < k; i++) {
            const a = r() * Math.PI * 2, rr = 18 + r() * 30, s = (22 + r() * 20) / 30;
            const mat = p?.deceased && i % 2 ? sageMat : leafMats[i % 3], geo = blobVariants[Math.floor(r() * 6)];
            dummy.position.set(C.x + Math.sin(a) * rr, C.y + 22 + r() * 34 - (i === 0 ? 12 : 0), C.z + Math.cos(a) * rr);
            dummy.rotation.set(r() * 3, r() * 3, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); addInst(geo, mat, dummy.matrix.clone());
            const bp = dummy.position.clone();
            if (!p?.deceased) for (let q = 0; q < 3; q++) {
              const d = new THREE.Vector3(r() - .5, r() * .9 - .1, r() - .5).normalize();
              dummy.position.copy(bp).addScaledVector(d, 30 * s * .93); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0);
              upv.copy(dummy.position).add(d); dummy.lookAt(upv); dummy.updateMatrix(); addInst(blossomGeo(), blMats[(i + q) % 3], dummy.matrix.clone());
            }
          }
        }
        const anchor = C.clone().add(new THREE.Vector3(0, n.depth === 0 ? -16 : 10, 0));
        if (!this.nodes[n.id] || this.nodes[n.id].ref) this.nodes[n.id] = { anchor, gen: n.depth, ref: !!n.ref, spouses: n.ref ? [] : n.spouses.filter(s => !s.dup).map(s => s.id) };
        if (!n.ref) for (const c of n.children) walk(c, { C });
      };
      walk(T.t, null);
    });
    const SY = 135, maxDAll = Math.max(1, ...plans.map(T => T.maxD));
    for (const e of inst) { const im = new THREE.InstancedMesh(e.geo, e.mat, e.list.length); e.list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = e.geo !== BG; im.receiveShadow = true; g.add(im); }
    // ground
    const gSize = gR * 12, gg = new THREE.PlaneGeometry(gSize, gSize, 100, 100); gg.rotateX(-Math.PI / 2);
    const gc1 = this.col('--grass1'), gc2 = this.col('--grass2'), gc3 = this.col('--fieldfar'), tmp = new THREE.Color(), gp = gg.attributes.position, gcol = [];
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), d = Math.hypot(x, z) / (gSize / 2);
      const nn = .5 + .25 * Math.sin(x * .011 + Math.cos(z * .007) * 2) + .25 * Math.sin(z * .013 + Math.sin(x * .005) * 3);
      tmp.copy(gc1).lerp(gc2, nn * .7).lerp(gc3, Math.min(1, d * 1.4)); gcol.push(tmp.r, tmp.g, tmp.b); }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(gcol, 3));
    const gt = texRep(grassTex(), gSize / 70, gSize / 70);
    const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: gt, bumpMap: gt, bumpScale: 1.2 }));
    ground.receiveShadow = true; g.add(ground); fadeOut(ground.material, gR * 1.05, gR * 2.6);
    const knoll = new THREE.Mesh(new THREE.SphereGeometry(gR * .5, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: this.col('--grass1').multiplyScalar(1.15), roughness: 1, map: gt }));
    knoll.scale.y = .04; knoll.receiveShadow = true; g.add(knoll);
    this.scene.fog = new THREE.Fog(this.col('--sky3'), 5000, 11000); this.gR = gR;
    Object.assign(this.sun.shadow.camera, { left: -gR, right: gR, top: gR, bottom: -gR, near: 10, far: 4000 }); this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.position.set(gR * .5, 1100, gR * .6);
    // a few flowering bushes around
    const rb = rnd('bushes');
    for (let i = 0; i < 12; i++) {
      const a = rb() * Math.PI * 2, d = gR * .55 + rb() * gR * .8, bush = new THREE.Group(), sz = 16 + rb() * 18; bush.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); g.add(bush);
      for (let k = 0; k < 4 + Math.floor(rb() * 3); k++) { const s = sz * (.55 + rb() * .5), m = new THREE.Mesh(blobVariants[k % 6], leafMats[k % 3]);
        m.scale.setScalar(s / 30); m.scale.y *= .8; m.position.set((rb() - .5) * sz * 1.6, s * .55, (rb() - .5) * sz * 1.6); m.castShadow = m.receiveShadow = true; bush.add(m); }
    }
    // butterflies
    this.flies = []; const rf = rnd('flies'), wt = wingTex();
    [['#e9963f'], ['#f4efe2'], ['#78aee6'], ['#f1cf55'], ['#e6a0bf']].forEach((c, i) => {
      const bf = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(c[0]), map: wt, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 });
      const wg = new THREE.PlaneGeometry(16, 13); wg.rotateX(-Math.PI / 2); wg.translate(8, 0, 0);
      const l = new THREE.Group(), r = new THREE.Group(), wl = new THREE.Mesh(wg, mat), wr = new THREE.Mesh(wg, mat); wl.scale.x = -1; l.add(wl); r.add(wr);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(.7, .5, 9, 6), new THREE.MeshStandardMaterial({ color: 0x2b2119 })); body.rotation.x = Math.PI / 2;
      bf.add(l, r, body); bf.scale.setScalar(1.6); g.add(bf);
      this.flies.push({ g: bf, l, r, R: 140 + rf() * (gR * .7), h: TH * .6 + rf() * (maxTop - TH * .6), sp: (.00018 + rf() * .00022) * (i % 2 ? 1 : -1), ph: rf() * 6 });
    });
    // frame the whole family
    this.resize();
    const fov = this.camera.fov * Math.PI / 180, aspect = Math.max(.45, this.camera.aspect || 1), Rf = maxR + 60 + xCursor;
    const need = Math.max((maxTop * .62) / Math.tan(fov / 2), Rf / Math.tan(fov / 2) / aspect) * 1.02;
    this.fit = need; this.fitY = maxTop * .5;
    const sk = forest.length + ':' + Math.round(gR) + ':' + Math.round(aspect * 10);
    if (sk !== this.sizeKey) { this.sizeKey = sk; this.g.dist = this.fit; this.g.target.set(0, this.fitY, 0); this.g.phi = 1.18; }
    this.makeTags();
  }
  makeTags() {
    const box = this.labels; box.innerHTML = '';
    for (const id in this.nodes) {
      const n = this.nodes[id]; if (n.ref) continue;
      n.tags = [id, ...n.spouses].map((pid, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag3' + (i ? ' sp' : ''); b.dataset.id = pid;
        b.innerHTML = '<img alt=""><span><b></b><small></small></span>'; box.append(b); return b; });
    }
    this.refreshTags();
  }
  refreshTags() {
    for (const b of this.labels.children) {
      const p = this.P?.(b.dataset.id); if (!p) continue;
      const im = b.querySelector('img'); const src = this.img(p); if (im.getAttribute('src') !== src) im.src = src;
      b.querySelector('b').textContent = this.nameOf(p); const y = this.yearsOf(p); const sm = b.querySelector('small'); sm.textContent = y; sm.hidden = !y;
      b.classList.toggle('f', p.gender === 'f'); b.classList.toggle('dec', !!p.deceased);
      b.classList.toggle('sel', b.dataset.id === this.sel); b.classList.toggle('hit', this.hits.has(b.dataset.id));
    }
    this.measure();
  }
  measure() { if (this.labels.hidden) return; for (const b of this.labels.children) { const w = b.offsetWidth; if (w) { b._w = w; b._h = b.offsetHeight; } else if (!b._w) { b._w = 150; b._h = 46; } } }
  setSelected(id) { this.sel = id; this.refreshTags(); if (id) this.focus(id); }
  setHits(ids) { this.hits = new Set(ids); this.refreshTags(); }
  focus(id) { const n = this.nodes[id] || Object.values(this.nodes).find(x => x.spouses?.includes(id)); if (!n) return;
    this.g.target.copy(n.anchor).setY(n.anchor.y + 10); this.g.dist = Math.min(this.g.dist, Math.max(this.fit * .32, 520)); this.idle = performance.now(); }
  fitView() { this.g.target.set(0, this.fitY, 0); this.g.dist = this.fit; this.g.phi = 1.18; this.idle = performance.now(); }
  start() { if (this.running) return; this.running = true; this.canvas.hidden = false; this.labels.hidden = false; this.resize(); this.measure(); const tick = now => { if (!this.running) return; this.frame(now); this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); this.canvas.hidden = true; this.labels.hidden = true; }
  frame(now) {
    if (document.hidden) return;
    const cam = this.camera, k = .12;
    if (!reduce.matches && now - this.idle > 5000 && !this.pts.size && !this.paused) this.g.theta += .0014;
    this.theta += (this.g.theta - this.theta) * k; this.phi += (this.g.phi - this.phi) * k; this.dist += (this.g.dist - this.dist) * k; this.target.lerp(this.g.target, k);
    cam.position.set(this.target.x + this.dist * Math.sin(this.phi) * Math.sin(this.theta), this.target.y + this.dist * Math.cos(this.phi), this.target.z + this.dist * Math.sin(this.phi) * Math.cos(this.theta));
    cam.lookAt(this.target);
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight, want = this.paused && W < 900 ? H * .27 : ((this.padBottom || 0) - (this.padTop || 0)) / 2;
    this.shift = (this.shift || 0) + (want - (this.shift || 0)) * .15;
    if (Math.abs(this.shift) > .5) cam.setViewOffset(W, H, 0, this.shift, W, H); else cam.clearViewOffset();
    if (this.scene.fog) { this.scene.fog.near = this.dist + this.gR * 1.6; this.scene.fog.far = this.scene.fog.near + this.gR * 4; }
    if (this.flies) for (const f of this.flies) {
      const tt = reduce.matches ? 0 : now, a = tt * f.sp + f.ph, R = f.R + Math.sin(tt * .0007 + f.ph) * 22;
      f.g.position.set(Math.cos(a) * R, f.h + Math.sin(tt * .0011 + f.ph) * 26, Math.sin(a) * R); f.g.rotation.y = f.sp > 0 ? -a : Math.PI - a;
      const flap = reduce.matches ? .5 : Math.sin(tt * .032 + f.ph) * 1.05; f.l.rotation.z = -flap; f.r.rotation.z = flap;
    }
    this.renderer.render(this.scene, cam);
    this.placeTags();
  }
  placeTags() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, v = new THREE.Vector3(), cam = this.camera, list = [];
    for (const id in this.nodes) {
      const n = this.nodes[id]; if (!n.tags) continue;
      v.copy(n.anchor).project(cam); const vis = v.z <= 1 && v.x > -1.3 && v.x < 1.3 && v.y > -1.3 && v.y < 1.3;
      const depth = cam.position.distanceTo(n.anchor), s = Math.min(w < 600 ? .9 : 1.05, Math.max(.5, this.dist / depth * (w < 600 ? .82 : .95)));
      list.push({ n, vis, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, depth, s });
    }
    // nearer and selected tags win; overlapping farther ones fade out
    const far = Math.min(1, Math.max(0, (this.dist / this.fit - .35) / .55));
    const pri = e => (e.n.tags.some(t => t.dataset.id === this.sel) ? -1e9 : 0) + (e.n.tags.some(t => this.hits.has(t.dataset.id)) ? -1e8 : 0) + e.depth / this.dist + far * .3 * (e.n.gen || 0);
    list.sort((a, b) => pri(a) - pri(b));
    const boxes = [];
    for (const e of list) {
      const tags = e.n.tags, s = e.s, widths = tags.map(t => t._w * s), total = widths.reduce((a, b) => a + b, 0) + (tags.length - 1) * 8 * s, hh = (tags[0]._h || 46) * s;
      const box = [e.x - total / 2, e.y - hh / 2, e.x + total / 2, e.y + hh / 2];
      const forced = pri(e) < 0;
      const clash = !forced && boxes.some(b => b[0] < box[2] + 6 && box[0] < b[2] + 6 && b[1] < box[3] + 3 && box[1] < b[3] + 3);
      const show = e.vis && !clash; if (show) boxes.push(box);
      // RTL: the person on the right, spouses to the left
      let x = box[2];
      tags.forEach((t, i) => {
        const cx = x - widths[i] / 2; x -= widths[i] + 8 * s;
        t.style.transform = `translate(${cx.toFixed(1)}px,${e.y.toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`;
        t.style.zIndex = String(100000 - Math.round(e.depth));
        t.classList.toggle('hid', !show);
        if (show) t.style.opacity = forced ? 1 : Math.min(1, Math.max(.55, 1.6 - e.depth / this.dist * .75)).toFixed(2);
      });
    }
  }
}
