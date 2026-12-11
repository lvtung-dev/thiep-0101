import * as THREE from './lib/three.module.min.js';

const C = {
  ivory: '#f3e8d3', card: '#fbf7f0', wine: '#6e1423', wineDeep: '#4a0d19',
  gold: 0xc9a45c, goldHex: '#c9a45c', goldInk: '#85612a', gold3: '#f1dca4', hair: 'rgba(150,112,58,.5)'
};
const TEX_DPR = 3;
/* The fold line rolls from the front of the envelope to the back as the flap turns, so the flap never leaves the paper edge. */
const HINGE_FRONT = 5, HINGE_BACK = -3.4;

const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const ease = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return 1 - Math.pow(1 - x, 3); };
const inOut = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:/i.test(src) && new URL(src, location.href).origin !== location.origin) { img.crossOrigin = 'anonymous'; }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('img ' + src));
    img.src = src;
  });
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h));
  return c;
}

function texOf(canvas, renderer) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function tile(ctx, img, w, h, size, alpha, op) {
  ctx.save();
  ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op;
  const th = size * img.height / img.width;
  for (let y = 0; y < h; y += th) { for (let x = 0; x < w; x += size) { ctx.drawImage(img, x, y, size, th); } }
  ctx.restore();
}

function roundedPath(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function makeEnvMap(renderer) {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x2b1712, side: THREE.BackSide })));
  const panel = (hex, k, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); scene.add(m);
  };
  panel(0xfff0d2, 7, 5, 2.4, -2.5, 4.5, 3.5);
  panel(0xffe2b4, 2.6, 2, 5, 5, 1, 2);
  panel(0xfff6e6, 1.6, 7, 3, 0, 0, 6);
  panel(0x8a2235, 1.4, 9, 3, 0, -5, 1);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0.035).texture;
  pm.dispose();
  return tex;
}

/* ---------- texture painters ---------- */

function paintPaper(ctx, w, h, imgs, base, grain = .42) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  tile(ctx, imgs.giay, w, h, 256 * TEX_DPR, grain, 'multiply');
}

/* On dark wine, multiply hides the fibres: lift them with overlay so the paper reads as cotton, not plastic. */
function paintWinePaper(ctx, w, h, imgs, base) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  tile(ctx, imgs.giay, w, h, 200 * TEX_DPR, .3, 'overlay');
  tile(ctx, imgs.giay, w, h, 200 * TEX_DPR, .45, 'multiply');
  ctx.save();
  for (let y = 0; y < h; y += 1.6 * TEX_DPR) {
    ctx.fillStyle = (Math.round(y / (1.6 * TEX_DPR)) % 2) ? 'rgba(255,215,205,.05)' : 'rgba(20,0,4,.07)';
    ctx.fillRect(0, y, w, .8 * TEX_DPR);
  }
  ctx.fillStyle = 'rgba(20,0,4,.06)';
  for (let x = 11 * TEX_DPR; x < w; x += 24 * TEX_DPR) { ctx.fillRect(x, 0, .9 * TEX_DPR, h); }
  ctx.restore();
}

function paintGoldStroke(ctx, imgs, draw, width) {
  const pat = ctx.createPattern(imgs.kim, 'repeat');
  pat.setTransform(new DOMMatrix().scale(TEX_DPR * 170 / imgs.kim.width));
  ctx.save();
  ctx.lineWidth = width; ctx.strokeStyle = C.goldHex; draw(); ctx.stroke();
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .55; ctx.strokeStyle = pat; draw(); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .35; ctx.lineWidth = Math.max(1, width * .35);
  ctx.strokeStyle = C.gold3; ctx.translate(-width * .2, -width * .2); draw(); ctx.stroke();
  ctx.restore();
}

function paintFoilText(ctx, imgs, text, font, x, y, opts = {}) {
  ctx.save();
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (opts.letterSpacing) { ctx.letterSpacing = opts.letterSpacing; }
  ctx.fillStyle = 'rgba(90,60,20,.35)'; ctx.fillText(text, x + TEX_DPR * .5, y + TEX_DPR * .8);
  const g = ctx.createLinearGradient(x - 60 * TEX_DPR, y - 30 * TEX_DPR, x + 60 * TEX_DPR, y + 30 * TEX_DPR);
  g.addColorStop(0, '#8f6a2c'); g.addColorStop(.35, '#d6b36c'); g.addColorStop(.5, '#f3e0ac'); g.addColorStop(.65, '#c9a45c'); g.addColorStop(1, '#7c5a23');
  ctx.fillStyle = g; ctx.fillText(text, x, y);
  ctx.restore();
}

function monogram(ctx, imgs, cx, cy, size) {
  ctx.save();
  ctx.font = `italic 300 ${size}px "Cormorant Garamond", serif`;
  paintFoilText(ctx, imgs, 'C', ctx.font, cx - size * .13, cy - size * .08);
  paintFoilText(ctx, imgs, 'T', ctx.font, cx + size * .13, cy + size * .14);
  ctx.restore();
}

/* Card faces: painted from the live DOM card so the swap to DOM is invisible. */
function paintCardBackground(ctx, w, h, imgs) {
  const k = TEX_DPR;
  paintPaper(ctx, w, h, imgs, C.card, .26);
  ctx.save();
  ctx.strokeStyle = C.goldHex; ctx.lineWidth = 1 * k; ctx.strokeRect(6.5 * k, 6.5 * k, w - 13 * k, h - 13 * k);
  ctx.strokeStyle = C.hair; ctx.lineWidth = .75 * k; ctx.strokeRect(10 * k, 10 * k, w - 20 * k, h - 20 * k);
  const mid = h / 2;
  const g = ctx.createLinearGradient(0, mid - 3 * k, 0, mid + 3 * k);
  g.addColorStop(0, 'rgba(120,90,50,0)'); g.addColorStop(.5, 'rgba(120,90,50,.16)'); g.addColorStop(.52, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(10 * k, mid - 3 * k, w - 20 * k, 6 * k);
  ctx.restore();
  monogram(ctx, imgs, w / 2, h * .82, 40 * k);
  paintFoilText(ctx, imgs, '01 · 01 · 2027', `600 ${11 * k}px "Cormorant SC", serif`, w / 2, h * .82 + 34 * k, { letterSpacing: 3 * k + 'px' });
}

function textNodesOf(el) {
  const out = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) { if (n.nodeValue.trim()) { out.push(n); } }
  return out;
}

function paintDomText(ctx, cardEl, cardRect) {
  const k = TEX_DPR;
  textNodesOf(cardEl).forEach((node) => {
    const el = node.parentElement;
    if (el.closest('[hidden]') || el.closest('[data-v2-copied]')) { return; }
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' && !el.closest('[data-v2-card]')) { return; }
    const range = document.createRange(); range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (!r.width) { return; }
    let text = node.nodeValue.trim();
    if (cs.textTransform === 'uppercase') { text = text.toUpperCase(); }
    ctx.save();
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
    if (cs.letterSpacing !== 'normal') { ctx.letterSpacing = parseFloat(cs.letterSpacing) * k + 'px'; }
    ctx.fillStyle = cs.color; ctx.globalAlpha = parseFloat(cs.opacity) || 1;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    const m = ctx.measureText(text);
    const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    const baseline = (r.top - cardRect.top) * k + (r.height * k - (asc + desc)) / 2 + asc;
    ctx.fillText(text, (r.left - cardRect.left) * k, baseline);
    const deco = cs.textDecorationLine;
    if (deco && deco.includes('underline')) {
      const off = parseFloat(cs.textUnderlineOffset) || 4;
      ctx.fillStyle = cs.textDecorationColor; ctx.globalAlpha = 1;
      ctx.fillRect((r.left - cardRect.left) * k, baseline + off * k, r.width * k, Math.max(1, parseFloat(cs.textDecorationThickness) || 1) * k);
    }
    ctx.restore();
  });
}

/* Seal = the .mono medallion of DESIGN.md: wine wax, gold-leaf rim, gold CT. kind: color | bump | metal */
function paintSeal(imgs, R, kind) {
  const S = 512, c = canvasOf(S, S), ctx = c.getContext('2d');
  const k = S / (2 * R), cx = S / 2, rimIn = R * .74 * k, rimOut = R * .9 * k;
  const gold = kind === 'color' ? null : (kind === 'bump' ? '#d8d8d8' : '#ffffff');
  if (kind === 'color') {
    ctx.fillStyle = C.wine; ctx.fillRect(0, 0, S, S);
    tile(ctx, imgs.nhung, S, S, S, .35, 'multiply');
    const g = ctx.createRadialGradient(S * .38, S * .32, 0, cx, cx, S * .55);
    g.addColorStop(0, 'rgba(255,190,190,.16)'); g.addColorStop(1, 'rgba(20,0,4,.28)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  } else if (kind === 'bump') {
    const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, S / 2);
    g.addColorStop(0, '#767676'); g.addColorStop(.7, '#808080'); g.addColorStop(1, '#505050');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(2px)';
  } else {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
  }
  const goldFill = () => {
    if (gold) { return gold; }
    const pat = ctx.createPattern(imgs.kim, 'repeat'); pat.setTransform(new DOMMatrix().scale(.45)); return pat;
  };
  ctx.beginPath(); ctx.arc(cx, cx, rimOut, 0, Math.PI * 2); ctx.arc(cx, cx, rimIn, 0, Math.PI * 2, true);
  if (!gold) { ctx.fillStyle = '#c9a45c'; ctx.fill('evenodd'); ctx.globalCompositeOperation = 'multiply'; }
  ctx.fillStyle = goldFill(); ctx.fill('evenodd');
  ctx.globalCompositeOperation = 'source-over';
  const fs = R * 1.0 * k;
  ctx.font = `italic 400 ${fs}px "Cormorant Garamond", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = gold || '#e2c27c';
  ctx.fillText('C', cx - fs * .15, cx - fs * .06);
  ctx.fillText('T', cx + fs * .14, cx + fs * .14);
  return c;
}

function waxRadius(a, R, seed) {
  return R * (1 + .045 * Math.sin(a * 5 + seed) + .03 * Math.sin(a * 11 + seed * 2.3) + .02 * Math.sin(a * 19 + seed * .7));
}

function sealShape(R, seed) {
  const s = new THREE.Shape(), N = 72;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, r = waxRadius(a, R, seed);
    if (i === 0) { s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } else { s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  }
  return s;
}

/* Shards: jagged rays from an off-centre point, each wedge follows the wax rim. */
function shardShapes(R, seed, cuts) {
  const rnd = (i) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const c0 = new THREE.Vector2((rnd(1) - .5) * R * .25, (rnd(2) - .5) * R * .25);
  const angles = cuts.map((a, i) => a + (rnd(i + 3) - .5) * .25);
  const ray = (a, i) => {
    const pts = [], steps = 4, end = waxRadius(a, R, seed) * 1.02;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps, r = lerp(0, end, t);
      const jitter = j < steps ? (rnd(i * 10 + j) - .5) * R * .16 : 0;
      pts.push(new THREE.Vector2(c0.x + Math.cos(a) * r - Math.sin(a) * jitter, c0.y + Math.sin(a) * r + Math.cos(a) * jitter));
    }
    return pts;
  };
  const rays = angles.map(ray);
  return angles.map((a0, i) => {
    const a1 = angles[(i + 1) % angles.length] + (i === angles.length - 1 ? Math.PI * 2 : 0);
    const s = new THREE.Shape(); s.moveTo(c0.x, c0.y);
    rays[i].forEach((p) => s.lineTo(p.x, p.y));
    for (let j = 1; j < 16; j++) { const a = lerp(a0, a1, j / 16), r = waxRadius(a, R, seed); s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    rays[(i + 1) % rays.length].slice().reverse().forEach((p) => s.lineTo(p.x, p.y));
    s.closePath();
    const mid = (a0 + a1) / 2;
    return { shape: s, dir: new THREE.Vector2(Math.cos(mid), Math.sin(mid)), seed: rnd(i + 40) };
  });
}

function remapUV(geo, x0, y0, w, h) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h); }
  uv.needsUpdate = true;
  return geo;
}

function shadowTexture(renderer, w, h, blur) {
  const pad = blur * 3, c = canvasOf(w + pad * 2, h + pad * 2), ctx = c.getContext('2d');
  ctx.filter = `blur(${blur}px)`; ctx.fillStyle = 'rgba(40,18,8,1)'; ctx.fillRect(pad, pad, w, h);
  const t = texOf(c, renderer); return { tex: t, pad };
}

/* ---------- the scene ---------- */

export function mountEnvelope(env, opts) {
  const slow = opts.slow || 1;
  const card = env.querySelector('[data-v2-card]');
  const holder = document.createElement('div');
  holder.className = 'pb3-stage'; holder.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  holder.appendChild(canvas);
  env.appendChild(holder);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', premultipliedAlpha: true });
  } catch (e) {
    holder.remove();
    throw e;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.environment = makeEnvMap(renderer);
  scene.environmentIntensity = .85;
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 6000);
  scene.add(new THREE.HemisphereLight(0xfff4e2, 0x5a2a20, .9));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.55); key.position.set(-260, 420, 520); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe8d0, .9); fill.position.set(120, -380, 420); scene.add(fill);
  const glint = new THREE.PointLight(0xfff0d0, 0, 520, 1.6); scene.add(glint);

  const imgs = opts.images;
  const L = {};
  const parts = {};
  const mats = [];
  let state = 'closed', t = 0, raf = 0, playing = null, visible = true, idleOn = !opts.reduced;
  let lastIdle = 0, idleRunning = false;
  const startIdle = () => { if (idleOn && !idleRunning) { idleRunning = true; raf = requestAnimationFrame(idleLoop); } };
  const T_OPEN = 1.3, T_CARD = 1.24;

  const gilt = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: .32 });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const velvetTex = (() => {
    const c = canvasOf(1024, 1024), x = c.getContext('2d');
    x.fillStyle = C.wine; x.fillRect(0, 0, 1024, 1024); tile(x, imgs.nhung, 1024, 1024, 1024, 1, 'source-over');
    const t2 = texOf(c, renderer); t2.wrapS = t2.wrapT = THREE.RepeatWrapping; return t2;
  })();
  const grainTex = (() => {
    const t2 = new THREE.Texture(imgs.giay); t2.needsUpdate = true; t2.colorSpace = THREE.NoColorSpace;
    t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(1.5, 2.2); return t2;
  })();
  const velvet = new THREE.MeshPhysicalMaterial({ map: velvetTex, color: new THREE.Color(1.35, 1.25, 1.25), roughness: .95, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xd8788a), sheenRoughness: .4 });

  function paperMat(canvasPainter, w, h, rough = .88) {
    const c = canvasOf(w * TEX_DPR, h * TEX_DPR);
    canvasPainter(c.getContext('2d'), c.width, c.height);
    const tex = texOf(c, renderer);
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: 0, bumpMap: grainTex, bumpScale: 1.6 });
    mats.push(m);
    return m;
  }

  function layout() {
    const r = env.getBoundingClientRect();
    const ds = env.dataset;
    L.w = r.width; L.cw = +ds.pbCw; L.hh = +ds.pbHh; L.hc = +ds.pbHc; L.ho = +ds.pbHo; L.s = +ds.pbS;
    L.side = +ds.pbSide || 0;
    L.top = 130;
    L.cvW = L.w + L.side * 2; L.cvH = L.ho + 40 + L.top;
    L.cyBox = L.hc / 2;
    L.D = Math.max(1500, L.w * 5.5);
    L.zBack = L.D * (1 / L.s - 1);
    L.Ww = L.cw + 16; L.Hw = L.hh + 14;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    renderer.setPixelRatio(dpr);
    renderer.setSize(L.cvW, L.cvH, false);
    holder.style.cssText = `position:absolute;z-index:2;left:${-L.side}px;top:${-L.top}px;width:${L.cvW}px;height:${L.cvH}px;pointer-events:none;`;
    canvas.style.width = '100%'; canvas.style.height = '100%';
    const cx = L.cvW / 2, cy = L.cyBox + L.top;
    const fullH = 2 * Math.max(cy, L.cvH - cy);
    camera.fov = 2 * Math.atan((fullH / 2) / L.D) * 180 / Math.PI;
    camera.aspect = L.cvW / fullH;
    camera.setViewOffset(L.cvW, fullH, 0, fullH / 2 - cy, L.cvW, L.cvH);
    camera.position.set(0, 0, L.D); camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  const boxY = (by, z = 0) => (L.cyBox - by) * (L.D - z) / L.D;

  function build() {
    Object.values(parts).forEach((o) => { if (o && o.parent) { o.parent.remove(o); } });
    mats.splice(0).forEach((m) => { if (m.map) { m.map.dispose(); } m.dispose(); });
    const { Ww, Hw, cw, hh } = L;
    const root = new THREE.Group(); scene.add(root); parts.root = root;

    const shadow = shadowTexture(renderer, 200, 200, 14);
    const shMat = new THREE.MeshBasicMaterial({ map: shadow.tex, transparent: true, opacity: .42, depthWrite: false });
    mats.push(shMat);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(Ww * 1.42, Hw * 1.46), shMat);
    parts.envShadow = sh;
    const tight = shadowTexture(renderer, 200, 200, 4);
    const tMat = new THREE.MeshBasicMaterial({ map: tight.tex, transparent: true, opacity: .5, depthWrite: false });
    mats.push(tMat);
    const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(Ww * 1.05, Hw * 1.05), tMat);
    parts.envShadowTight = sh2;

    const envG = new THREE.Group(); root.add(envG); parts.env = envG;
    sh.position.set(4, -12, -6); sh2.position.set(1, -3, -5); envG.add(sh, sh2);
    buildEnvelope(envG);

    const cardG = new THREE.Group(); root.add(cardG); parts.card = cardG;
    buildCard(cardG);

    const cShMat = new THREE.MeshBasicMaterial({ map: shadow.tex, transparent: true, opacity: 0, depthWrite: false });
    mats.push(cShMat);
    /* Sits behind the farthest point the QR leaf swings to, so the leaf never cuts through it; scaled up to cancel the extra depth. */
    const shDepth = hh + 8, shGrow = (L.D + shDepth) / L.D;
    const csh = new THREE.Mesh(new THREE.PlaneGeometry(cw * 1.22 * shGrow, hh * 2.35 * shGrow), cShMat);
    csh.position.set(4, -7, -shDepth); parts.cardShadow = csh; cardG.add(csh);

    buildDust(root);
  }

  function buildEnvelope(g) {
    const { Ww, Hw } = L;
    const k = TEX_DPR, wine = '#5e0f1d';
    const liningMat = paperMat((x, w, h) => {
      x.fillStyle = '#5a0e1b'; x.fillRect(0, 0, w, h);
      tile(x, imgs.nhung, w, h, 340 * k, .9, 'source-over');
      x.fillStyle = 'rgba(40,0,8,.35)'; x.fillRect(0, 0, w, h);
      const step = 22 * k;
      const lattice = () => {
        x.beginPath();
        for (let d = -h; d < w + h; d += step) { x.moveTo(d, 0); x.lineTo(d + h, h); x.moveTo(d + h, 0); x.lineTo(d, h); }
      };
      x.save(); x.globalAlpha = .55; paintGoldStroke(x, imgs, lattice, .45 * k); x.restore();
      x.fillStyle = '#d9b874';
      for (let yy = 0; yy < h + step; yy += step) { for (let xx = (Math.round(yy / step) % 2) * step / 2; xx < w + step; xx += step) { x.beginPath(); x.arc(xx, yy, .8 * k, 0, Math.PI * 2); x.fill(); } }
    }, Ww, Hw, .75);
    const backMat = paperMat((x, w, h) => paintWinePaper(x, w, h, imgs, wine), Ww, Hw);
    const back = new THREE.Mesh(new THREE.BoxGeometry(Ww, Hw, 1.2), [gilt, gilt, gilt, gilt, liningMat, backMat]);
    back.position.z = -3.4; g.add(back);

    const vY = -Hw * .02;
    const front = new THREE.Shape();
    front.moveTo(-Ww / 2, -Hw / 2); front.lineTo(Ww / 2, -Hw / 2); front.lineTo(Ww / 2, Hw / 2 - 1);
    front.quadraticCurveTo(Ww * .18, vY + Hw * .08, 0, vY); front.quadraticCurveTo(-Ww * .18, vY + Hw * .08, -Ww / 2, Hw / 2 - 1);
    front.closePath();
    const frontMat = paperMat((x, w, h) => {
      paintWinePaper(x, w, h, imgs, wine);
      const P = (px, py) => [(px + Ww / 2) * k, (Hw / 2 - py) * k];
      const crease = (a2, b2, col) => { x.save(); x.strokeStyle = col; x.lineWidth = 1.4 * k; x.beginPath(); x.moveTo(...P(...a2)); x.lineTo(...P(...b2)); x.stroke(); x.restore(); };
      const fhS = Hw * .6, tipY = Hw / 2 - fhS + 6;
      x.save(); x.filter = `blur(${3 * k}px)`; x.strokeStyle = 'rgba(15,0,3,.8)'; x.lineWidth = 4 * k;
      x.beginPath(); x.moveTo(...P(-Ww / 2, Hw / 2 - 4)); x.lineTo(...P(0, tipY - 4)); x.lineTo(...P(Ww / 2, Hw / 2 - 4)); x.stroke(); x.restore();
      const meet = [0, -Hw * .2];
      crease([-Ww / 2, -Hw / 2], meet, 'rgba(20,0,4,.35)');
      crease([Ww / 2, -Hw / 2], meet, 'rgba(20,0,4,.35)');
      x.save(); x.translate(0, 1.2 * k);
      crease([-Ww / 2, -Hw / 2], meet, 'rgba(255,200,190,.12)');
      crease([Ww / 2, -Hw / 2], meet, 'rgba(255,200,190,.12)');
      x.restore();
      const gr = x.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,220,210,.0)'); gr.addColorStop(1, 'rgba(20,0,4,.18)');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
    }, Ww, Hw, .8);
    const frontFace = remapUV(new THREE.ShapeGeometry(front, 24), -Ww / 2, -Hw / 2, Ww, Hw);
    const fm = new THREE.Mesh(frontFace, frontMat); fm.position.z = 4.2; g.add(fm);
    const frontEdge = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: 1, bevelEnabled: false, curveSegments: 24 }), [hidden, gilt]);
    frontEdge.position.z = 3.2; g.add(frontEdge);

    const fh = Hw * .6;
    const flap = new THREE.Shape();
    flap.moveTo(-Ww / 2, 0);
    const seg = (x0, y0, x1, y1) => { for (let i = 1; i <= 24; i++) { flap.lineTo(lerp(x0, x1, i / 24), lerp(y0, y1, i / 24)); } };
    seg(-Ww / 2, 0, Ww / 2, 0); seg(Ww / 2, 0, Ww * .07, -fh + 6);
    flap.quadraticCurveTo(0, -fh - 2, -Ww * .07, -fh + 6); seg(-Ww * .07, -fh + 6, -Ww / 2, 0);
    const pivot = new THREE.Group(); pivot.position.set(0, Hw / 2, HINGE_FRONT); g.add(pivot); parts.flap = pivot;
    const flapFrontMat = paperMat((x, w, h) => {
      paintWinePaper(x, w, h, imgs, '#66111f');
      const P = (px, py) => [(px + Ww / 2) * k, (-py) * k];
      const inset = 9;
      const draw = () => { x.beginPath(); x.moveTo(...P(-Ww / 2 + inset * 1.6, -inset * .6)); x.lineTo(...P(0, -fh + inset * 1.7)); x.lineTo(...P(Ww / 2 - inset * 1.6, -inset * .6)); };
      paintGoldStroke(x, imgs, draw, 1.6 * k);
      const gr = x.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(20,0,4,.12)'); gr.addColorStop(1, 'rgba(255,220,210,0)');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
    }, Ww, fh + 4, .8);
    const flapAlpha = (() => {
      const c = canvasOf(512, 512 * (fh + 4) / Ww), x = c.getContext('2d'), kx = c.width / Ww, ky = c.height / (fh + 4);
      x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff';
      x.beginPath(); flap.getPoints(24).forEach((pt, i) => { const X = (pt.x + Ww / 2) * kx, Y = -pt.y * ky; if (i) { x.lineTo(X, Y); } else { x.moveTo(X, Y); } }); x.fill();
      const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.NoColorSpace; return t2;
    })();
    const grid = () => { const g2 = new THREE.PlaneGeometry(Ww, fh + 4, 30, 24); g2.translate(0, -(fh + 4) / 2, 0); return g2; };
    const bendU = { value: 0 }; parts.flapBend = bendU; parts.flapLen = fh;
    const bendable = (m) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uBend = bendU;
        sh.vertexShader = 'uniform float uBend;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.z += uBend * transformed.y * transformed.y;');
      };
      m.customProgramCacheKey = () => 'flap-bend';
      return m;
    };
    const flapLines = (() => {
      const c = canvasOf(Ww * TEX_DPR, (fh + 4) * TEX_DPR), x = c.getContext('2d');
      const P = (px, py) => [(px + Ww / 2) * k, (-py) * k], inset = 9;
      x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = '#fff'; x.lineWidth = 2.2 * k;
      x.beginPath(); x.moveTo(...P(-Ww / 2 + inset * 1.6, -inset * .6)); x.lineTo(...P(0, -fh + inset * 1.7)); x.lineTo(...P(Ww / 2 - inset * 1.6, -inset * .6)); x.stroke();
      const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.NoColorSpace; return t2;
    })();
    flapFrontMat.metalnessMap = flapLines; flapFrontMat.metalness = 1;
    flapFrontMat.alphaMap = flapAlpha; flapFrontMat.alphaTest = .5; flapFrontMat.alphaToCoverage = true; bendable(flapFrontMat);
    const ffm = new THREE.Mesh(grid(), flapFrontMat); ffm.position.z = .85; pivot.add(ffm);
    const liningBack = liningMat.clone(); liningBack.side = THREE.BackSide; liningBack.alphaMap = flapAlpha; liningBack.alphaTest = .5; liningBack.alphaToCoverage = true; bendable(liningBack); mats.push(liningBack);
    const fbm = new THREE.Mesh(grid(), liningBack);
    fbm.position.z = 0; pivot.add(fbm);
    const flapGilt = bendable(gilt.clone()); mats.push(flapGilt);
    const fe = new THREE.Mesh(new THREE.ExtrudeGeometry(flap, { depth: .85, bevelEnabled: false, curveSegments: 24 }), [hidden, flapGilt]);
    fe.position.z = 0; pivot.add(fe);
    parts.sealAnchor = new THREE.Vector3(0, Hw / 2 - fh + 14, 8.2);
    buildSeal(g);
  }

  function buildSeal(g) {
    const R = Math.max(22, Math.min(30, L.Ww * .095));
    const bumpTex = texOf(paintSeal(imgs, R * 1.06, 'bump'), renderer); bumpTex.colorSpace = THREE.NoColorSpace;
    const metalTex = texOf(paintSeal(imgs, R * 1.06, 'metal'), renderer); metalTex.colorSpace = THREE.NoColorSpace;
    const colTex = texOf(paintSeal(imgs, R * 1.06, 'color'), renderer);
    [bumpTex, metalTex, colTex].forEach((tx) => { tx.repeat.set(1 / (2 * R * 1.06), 1 / (2 * R * 1.06)); tx.offset.set(.5, .5); });
    const wax = new THREE.MeshPhysicalMaterial({ map: colTex, bumpMap: bumpTex, bumpScale: 2.2, metalnessMap: metalTex, metalness: 1, roughness: .36, clearcoat: .6, clearcoatRoughness: .28 });
    mats.push(wax);
    const extr = { depth: 3, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 2.6, bevelSegments: 5, curveSegments: 40 };
    const whole = new THREE.Mesh(new THREE.ExtrudeGeometry(sealShape(R, 1.7), extr), [wax, wax]);
    const sealG = new THREE.Group(); sealG.position.copy(parts.sealAnchor); g.add(sealG);
    sealG.add(whole);
    parts.seal = sealG; parts.sealWhole = whole; parts.sealR = R;
    const shapes = shardShapes(R, 2.3, [.06, Math.PI - .05]);
    const shardExtr = { ...extr, bevelThickness: 1.6, bevelSize: 1.1, bevelSegments: 3 };
    parts.shards = shapes.map((sh) => {
      const m = wax.clone(); m.transparent = true; mats.push(m);
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sh.shape, shardExtr), [m, m]);
      mesh.visible = false; mesh.userData = sh; sealG.add(mesh);
      return mesh;
    });
    {
      parts.shards.forEach((mesh) => {
        const top = mesh.userData.dir.y > 0;
        mesh.userData.top = top;
        parts.flap.add(mesh);
        mesh.position.set(0, parts.sealAnchor.y - L.Hw / 2, parts.sealAnchor.z - HINGE_FRONT);
        mesh.userData.base = mesh.position.clone();
      });
    }
  }

  function buildCard(g) {
    const { cw, hh } = L;
    const rect = card.getBoundingClientRect();
    const full = canvasOf(cw * TEX_DPR, hh * 2 * TEX_DPR);
    const fx = full.getContext('2d');
    paintCardBackground(fx, full.width, full.height, imgs);
    const bgURL = full.toDataURL('image/jpeg', .92);
    card.style.backgroundImage = `url(${bgURL})`;
    card.style.backgroundSize = '100% 100%';
    if (imgs.qr) {
      const qi = card.querySelector('[data-v2-qr-img]').getBoundingClientRect();
      fx.imageSmoothingEnabled = false; fx.globalCompositeOperation = 'multiply';
      fx.drawImage(imgs.qr, (qi.left - rect.left) * TEX_DPR, (qi.top - rect.top) * TEX_DPR, qi.width * TEX_DPR, qi.height * TEX_DPR);
    }
    if (imgs.qr) {
      const qi = card.querySelector('[data-v2-qr-img]').getBoundingClientRect();
      fx.globalCompositeOperation = 'lighten'; fx.fillStyle = '#2a1f19';
      fx.fillRect((qi.left - rect.left) * TEX_DPR, (qi.top - rect.top) * TEX_DPR, qi.width * TEX_DPR, qi.height * TEX_DPR);
    }
    fx.globalCompositeOperation = 'source-over';
    paintDomText(fx, card, rect);
    const half = (y0, rot) => {
      const c = canvasOf(full.width, full.height / 2); c.getContext('2d').drawImage(full, 0, -y0);
      const tx = texOf(c, renderer);
      if (rot) { tx.center.set(.5, .5); tx.rotation = Math.PI; }
      return tx;
    };
    const faceMat = (tex) => {
      const m = new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0x000000), roughness: .82, specularIntensity: 1, toneMapped: false });
      mats.push(m); return m;
    };
    const plain = paperMat((x, w, h) => paintPaper(x, w, h, imgs, C.card), cw, hh);
    [plain].forEach((m) => { m.emissiveMap = m.map; m.emissive = new THREE.Color(.42, .42, .42); m.color = new THREE.Color(.62, .62, .62); });
    const topFace = faceMat(half(0, true));
    const botFace = faceMat(half(full.height / 2, false));
    parts.faceMats = [topFace, botFace];
    const panelGeo = new THREE.BoxGeometry(cw, hh, .9);
    /* Folded backwards: the QR leaf hangs behind the info panel and swings up away from the viewer. */
    const frontPanel = new THREE.Mesh(panelGeo, [gilt, gilt, gilt, gilt, botFace, plain]);
    g.add(frontPanel);
    const hinge = new THREE.Group(); g.add(hinge);
    hinge.position.set(0, hh / 2, 0);
    const leaf = new THREE.Mesh(panelGeo, [gilt, gilt, gilt, gilt, plain, topFace]);
    leaf.position.set(0, -hh / 2, -1.0);
    hinge.add(leaf);
    parts.cover = hinge;
  }

  function buildDust(root) {
    const N = 36;
    const c = canvasOf(64, 64), x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,246,214,1)'); gr.addColorStop(.25, 'rgba(241,220,164,.8)'); gr.addColorStop(1, 'rgba(201,164,92,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tex = texOf(c, renderer);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const r = (j) => { const v = Math.sin((i + 1) * (91.7 + j * 13.3)) * 43758.5453; return v - Math.floor(v); };
      seed.set([r(1), r(2), r(3), r(4)], i * 4);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: tex, size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.NormalBlending, color: 0xe2c27c, opacity: 0 });
    mats.push(mat);
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5;
    root.add(pts);
    parts.dust = pts; parts.dustSeed = seed;
  }

  /* ---------- pose(t): every part is a pure function of t, so close = open played backwards ---------- */
  function envPose(tt) {
    const yC = boxY(L.hc / 2 + 2, -L.zBack);
    const zO = -L.zBack - 110;
    const yO = boxY(L.hh * 1.5, zO);
    return { y: lerp(yC, yO, smooth(.25, .95, tt)), z: lerp(-L.zBack, zO, smooth(.6, 1.15, tt)) };
  }

  function pose(tt, idle) {
    const { Hw, hh } = L;
    const e = envPose(tt);
    const press = ease(0, .03, tt) * (1 - smooth(.1, .2, tt));
    const env = parts.env;
    env.position.set(0, e.y, e.z - press * 5);
    const tilt = -.14 * (1 - inOut(.3, 1.0, tt));
    env.rotation.set(tilt, idle ? Math.sin(idle * .5) * .01 : 0, 0);
    if (idle) { env.position.y += Math.sin(idle * 1.1) * 1.4; }
    parts.envShadow.material.opacity = .5 + press * .1;
    parts.envShadowTight.material.opacity = .55 * (1 - smooth(.3, .8, tt));

    const sealT = tt;
    const intact = sealT < .13;
    parts.sealWhole.visible = intact;
    parts.seal.scale.set(1 - press * .08, 1 - press * .08, 1 - press * .15);
    parts.shards.forEach((m) => { m.visible = !intact; });
    {
      const crack = smooth(.13, .2, tt);
      parts.shards.forEach((m) => {
        m.position.copy(m.userData.base);
        m.position.y += (m.userData.top ? 1.3 : -.7) * crack;
        m.material.opacity = 1 - smooth(.3, .37, tt);
        m.visible = !intact && tt < .37;
      });
    }

    /* The flap opens, then folds shut again behind the card once the card has left the pocket. */
    const fk = inOut(.17, .62, tt) - inOut(1.0, 1.18, tt);
    parts.flap.rotation.x = -Math.PI * fk;
    parts.flap.position.z = lerp(HINGE_FRONT, HINGE_BACK, fk);
    parts.flapBend.value = Math.sin(Math.PI * fk) * 16 / (parts.flapLen * parts.flapLen);

    const cg = parts.card;
    const finalY = boxY(hh * 1.5, 0);
    const rel = Hw * 1.02 * smooth(.45, .95, tt) - 3;
    const inPocket = new THREE.Vector3(0, rel, 0).applyEuler(env.rotation).add(env.position);
    const k2 = inOut(.9, T_CARD, tt);
    const p = new THREE.Vector3(0, lerp(inPocket.y, finalY, k2), lerp(inPocket.z, 0, k2));
    p.z += Math.sin(Math.PI * k2) * 22;
    cg.rotation.set(Math.sin(Math.PI * k2) * -.08 + tilt * (1 - k2), 0, 0);
    parts.cover.rotation.x = Math.PI * inOut(1.0, T_CARD, tt);
    cg.position.copy(p);
    const lit = 1 - smooth(T_CARD - .26, T_CARD, tt);
    parts.faceMats.forEach((m) => { m.color.setScalar(lit * .6); m.emissive.setScalar(.4 + .6 * (1 - lit)); m.specularIntensity = lit; m.envMapIntensity = lit; });
    const unf = Math.max(0, -Math.cos(parts.cover.rotation.x));
    parts.cardShadow.position.y = (-7 + hh / 2 * unf) * (L.D + hh + 8) / L.D;
    parts.cardShadow.scale.set(1, lerp(.5, 1, unf), 1);
    parts.cardShadow.material.opacity = smooth(.45, .7, tt) * .26;

    glint.intensity = 0;
    if (tt > .03 && tt < .38) {
      const ph = smooth(.03, .38, tt);
      glint.intensity = 1.1e4 * Math.sin(Math.PI * ph); glint.distance = 300;
      glint.position.set(lerp(-L.Ww * .7, L.Ww * .7, ph), e.y + L.Hw * .42, 90);
    } else if (tt >= .38 && tt < 1.3) {
      const g = smooth(.38, .55, tt) * (1 - smooth(1, 1.3, tt));
      glint.intensity = 2.2e4 * g; glint.distance = 520;
      glint.position.set(lerp(-L.Ww * .8, L.Ww * .8, smooth(.1, 1.25, tt)), lerp(e.y + 120, finalY - 60, smooth(.2, 1.2, tt)), 160);
    } else if (idle) {
      const ph = (idle % 5.5) / 5.5;
      const sp = parts.seal.getWorldPosition(new THREE.Vector3());
      glint.intensity = 55 * Math.sin(Math.PI * smooth(0, .5, ph));
      glint.distance = 160;
      glint.position.set(sp.x + lerp(-70, 70, smooth(0, .5, ph)), sp.y + 40, sp.z + 70);
    }

    const dm = parts.dust.material, dp = parts.dust.geometry.attributes.position, sd = parts.dustSeed;
    const dk = smooth(.5, .75, tt) * (1 - smooth(1.05, T_CARD, tt));
    dm.opacity = dk * .55;
    parts.dust.visible = dk > .002;
    if (parts.dust.visible) {
      const sweep = smooth(.5, T_CARD, tt);
      for (let i = 0; i < dp.count; i++) {
        const a = sd[i * 4], b = sd[i * 4 + 1], c2 = sd[i * 4 + 2], d = sd[i * 4 + 3];
        const along = (a - .5) * L.cw * 1.3 + lerp(-L.cw * .5, L.cw * .5, sweep);
        dp.setXYZ(i, along + Math.sin(tt * 3 + d * 9) * 6, finalY + (b - .5) * L.hh * 1.8 + (sweep - .5) * (c2 - .5) * 120, 24 + c2 * 50);
      }
      dp.needsUpdate = true;
      dm.size = 4.5;
    }
  }

  function render() { renderer.render(scene, camera); }

  function frameAt(tt, idle) { t = tt; pose(tt, idle); render(); }

  function swapToDom(on) {
    parts.card.visible = !on;
    env.classList.toggle('pb3-card-dom', on);
  }

  function play(from, to, dur, done) {
    cancelAnimationFrame(raf); idleRunning = false;
    const t0 = performance.now();
    playing = { from, to };
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / (dur * 1000 * slow));
      const tt = lerp(from, to, k);
      if (to > from && tt >= T_CARD - .005 && parts.card.visible) { swapToDom(true); }
      if (to < from && parts.card.visible === false) { swapToDom(false); }
      frameAt(tt);
      if (k < 1) { raf = requestAnimationFrame(step); } else { playing = null; if (done) { done(); } }
    };
    raf = requestAnimationFrame(step);
  }

  function idleLoop() {
    const now = performance.now();
    if (state !== 'closed' || playing) { idleRunning = false; return; }
    raf = requestAnimationFrame(idleLoop);
    if (!visible || document.hidden) { return; }
    if (now - lastIdle < 1000 / 30 - 2) { return; }
    lastIdle = now;
    frameAt(0, now / 1000);
  }

  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { rootMargin: '80px' });
  io.observe(holder);

  function rebuild() {
    layout(); build();
    if (state === 'open') { swapToDom(true); frameAt(T_OPEN); } else { swapToDom(false); frameAt(0); }
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (!playing) { rebuild(); } }, 120); });

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); console.warn('[3d] fallback: context lost'); api.dispose(); if (opts.onFallback) { opts.onFallback(); } });

  rebuild();

  const api = {
    open(instant) {
      state = 'open';
      if (instant) { cancelAnimationFrame(raf); swapToDom(true); frameAt(T_OPEN); return; }
      play(t, T_OPEN, (T_OPEN - t), () => { swapToDom(true); });
    },
    close(instant) {
      state = 'closed';
      swapToDom(false);
      if (instant) { cancelAnimationFrame(raf); idleRunning = false; frameAt(0); startIdle(); return; }
      play(t, 0, t * .7, startIdle);
    },
    seek(tt) { cancelAnimationFrame(raf); swapToDom(tt >= T_CARD); frameAt(tt); },
    relayout() { rebuild(); },
    dispose() { cancelAnimationFrame(raf); io.disconnect(); renderer.dispose(); holder.remove(); env.classList.remove('pb3-card-dom'); },
    snapshot() { render(); return canvas.toDataURL('image/png'); },
    debug: { parts, L, THREE, render: () => render() },
    canvas
  };
  startIdle();
  return api;
}
