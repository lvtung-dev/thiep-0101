(function () {
const NS = 'http://www.w3.org/2000/svg';
const H = 210;
const FRAME_MS = 1000 / 20;
const COMPACT = 0.22;

const V = {
  top: 120, tier: 84, tie: [8, 112],
  hemC1: [120, 64], hemC2: [52, 96], tierC1: [84, 48], tierC2: [36, 84],
  folds: 11, bodyTop: .06, bodyBot: .03, tierTop: .05, tierBot: .02,
  tails: [{ c1: [28, 124], c2: [22, 140], tip: [4, 148], width: 16, amp: 1 }],
  speed: 1,
};

const f = n => n.toFixed(1);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
}
const bez = (p0, p1, p2, p3, n = 22) => Array.from({ length: n + 1 }, (_, k) => cubic(p0, p1, p2, p3, k / n));
function ripple(p0, p1, p2, p3, amp, waves, phase, n = 56) {
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, a = cubic(p0, p1, p2, p3, t), b = cubic(p0, p1, p2, p3, Math.min(1, t + .01));
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const o = amp * Math.sin(Math.PI * t) * (Math.sin(t * Math.PI * 2 * waves - phase) + .35 * Math.sin(t * Math.PI * 5.3 * waves - phase * 1.7));
    pts.push([a[0] - dy / L * o, a[1] + dx / L * o]);
  }
  return pts;
}
const line = pts => pts.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join('');
const tail = pts => pts.map(p => 'L' + f(p[0]) + ' ' + f(p[1])).join('');

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) { n.setAttribute(k, attrs[k]); }
  parent.appendChild(n);
  return n;
}

function defs(root, V, side) {
  const d = el('defs', {}, root);
  d.innerHTML = `
  <linearGradient id="vb${side}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fffaf0" stop-opacity="${V.bodyTop}"/><stop offset="1" stop-color="#fffaf0" stop-opacity="${V.bodyBot}"/>
  </linearGradient>
  <linearGradient id="vt${side}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="${V.tierTop}"/><stop offset="1" stop-color="#fff" stop-opacity="${V.tierBot}"/>
  </linearGradient>
  <linearGradient id="vtl${side}" gradientUnits="userSpaceOnUse" x1="0" y1="160" x2="0" y2="240">
    <stop offset="0" stop-color="#fffaf0" stop-opacity="0"/><stop offset=".2" stop-color="#fffaf0" stop-opacity="${V.bodyTop * 1.6}"/><stop offset="1" stop-color="#fffaf0" stop-opacity="${V.bodyBot}"/>
  </linearGradient>
  <linearGradient id="vs${side}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#03120c" stop-opacity=".26"/><stop offset="1" stop-color="#03120c" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="vmg${side}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".12" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset=".62" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/>
  </linearGradient>
  <mask id="vm${side}" maskUnits="userSpaceOnUse" x="-20" y="-10" width="260" height="320"><rect x="-20" y="-10" width="260" height="320" fill="url(#vmg${side})"/></mask>
  <clipPath id="vc${side}"><use href="#vbody${side}"/><use href="#vtail${side}0"/><use href="#vtail${side}1"/></clipPath>
  <radialGradient id="vp${side}" cx=".36" cy=".32" r=".78">
    <stop offset="0" stop-color="#fffdf8"/><stop offset=".45" stop-color="#f4ece0"/><stop offset=".8" stop-color="#ede3d3"/><stop offset=".92" stop-color="#dfe8dc"/><stop offset="1" stop-color="#cfc2ae"/>
  </radialGradient>
  <radialGradient id="vg${side}">
    <stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".35" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>`;
  return d.querySelector(`#vtl${side}`);
}

function softFold(parent, seed, scale = 1) {
  const w = (4 + rnd(seed) * 10) * scale, k = .6 + rnd(seed + 7) * .8;
  return [[w * 2.2, .035], [w, .06], [w * .35, .10]].map(([sw, op]) =>
    el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': f(op * k * 100) / 100, 'stroke-width': f(sw), 'stroke-linecap': 'round' }, parent));
}
function edge(root, w, strong, glowRoot) {
  return [
    el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': .07 * strong, 'stroke-width': 10 * w, 'stroke-linecap': 'round' }, glowRoot),
    el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': .09 * strong, 'stroke-width': 3.6 * w, 'stroke-linecap': 'round' }, glowRoot),
    el('path', { fill: 'none', stroke: '#c9a96e', 'stroke-opacity': .5 * strong, 'stroke-width': .7 * w, transform: 'translate(0 .45)' }, root),
    el('path', { fill: 'none', stroke: '#fff8ec', 'stroke-opacity': .8 * strong, 'stroke-width': .6 * w }, root),
    el('path', { fill: 'none', stroke: '#fffdf6', 'stroke-opacity': .5 * strong, 'stroke-width': 1.1 * w, 'stroke-linecap': 'round' }, root),
    el('path', { fill: 'none', stroke: '#c9a96e', 'stroke-opacity': .35 * strong, 'stroke-width': .8 * w, 'stroke-linecap': 'round' }, root),
  ];
}
function pearl(root, side, r) {
  const g = el('g', {}, root);
  el('circle', { r: r + .2, fill: 'rgba(80,60,30,.22)', cy: .55 }, g);
  el('circle', { r, fill: `url(#vp${side})` }, g);
  el('circle', { r: Math.max(.45, r * .26), cx: -r * .34, cy: -r * .36, fill: '#fff' }, g);
  return g;
}

function build(root, V, side) {
  const shadowG = el('g', {}, root);
  const bodyG = el('g', {}, root);
  const tailGrad = defs(bodyG, V, side);
  const shadow = el('path', { fill: `url(#vs${side})`, transform: 'translate(5 9)' }, shadowG);
  root = bodyG;
  const warm = el('path', { fill: '#d9c6a2', 'fill-opacity': .09 }, root);
  const body = el('path', { id: `vbody${side}`, fill: `url(#vb${side})` }, root);
  const tails = V.tails.map((_, j) => ({ warm: el('path', { fill: '#d9c6a2', 'fill-opacity': .07 }, root), fill: el('path', { id: `vtail${side}${j}`, fill: `url(#vtl${side})` }, root) }));
  const glowRoot = el('g', { 'clip-path': `url(#vc${side})` }, root);
  const tier = el('path', { fill: `url(#vt${side})` }, root);
  const foldRoot = el('g', { mask: `url(#vm${side})` }, el('g', { 'clip-path': `url(#vc${side})` }, root));
  const folds = Array.from({ length: V.folds }, (_, i) => softFold(foldRoot, i * 3 + side));
  const tierFolds = Array.from({ length: 5 }, (_, i) => softFold(foldRoot, 50 + i * 3 + side));
  tails.forEach((t, j) => { t.folds = [0, 1, 2].map(k => softFold(glowRoot, 90 + j * 5 + k)); });
  const edges = [edge(root, 1, 1, glowRoot), edge(root, .8, .42, glowRoot), ...V.tails.map((_, j) => edge(root, .75, j ? .6 : .85, glowRoot))];
  const glints = [0, 1, 2, 3].map(() => el('circle', { r: 1.6, fill: `url(#vg${side})` }, root));

  let gather = 'M0 0', x = 0, i = 0;
  while (x < V.top) {
    const wdt = 3 + rnd(200 + i + side * 31) * 4, h = 1.6 + rnd(300 + i + side * 17) * 3.4;
    gather += ` Q${f(x + wdt / 2)} ${f(h)} ${f(Math.min(V.top, x + wdt))} 0`;
    x += wdt; i++;
  }
  el('path', { d: `${gather} L0 0Z`, fill: '#fffdf8', 'fill-opacity': .22 }, root);
  el('path', { d: `M0 .6 L${V.top} .6`, stroke: '#c9a96e', 'stroke-opacity': .45, 'stroke-width': .6 }, root);
  pearl(root, side, 1.9).setAttribute('transform', `translate(${V.top} 2.2)`);

  const lobes = Array.from({ length: 6 }, (_, i) => softFold(root, 400 + i * 2 + side, .3));
  const knot = { thread: el('path', { fill: 'none', stroke: '#d6b878', 'stroke-opacity': .85, 'stroke-width': .4 }, root), drops: [1.3, 1.1].map(r => pearl(root, side, r)), pearls: [2.2, 1.5, 1.1].map(r => pearl(root, side, r)) };
  return { tailGrad, warm, body, shadow, bodyG, tails, tier, folds, tierFolds, edges, glints, lobes, knot };
}

function draw(P, V, s) {
  const tie = [V.tie[0] + s.sway * 2.4 + s.gust * 4, V.tie[1] - s.gust * 5];
  const hem = ripple([V.top, 2], [V.hemC1[0] + s.sway * 5, V.hemC1[1] - s.gust * 8], [V.hemC2[0] + s.sway * 10 + s.gust * 12, V.hemC2[1] - s.gust * 14 + s.sway * 3], tie, s.amp, 3, s.phase);
  const tierHem = ripple([V.tier, 2], [V.tierC1[0] + s.lag * 5, V.tierC1[1] - s.gust * 5], [V.tierC2[0] + s.lag * 9 + s.gust * 9, V.tierC2[1] - s.gust * 11], [tie[0] + 4, tie[1] - 7], s.amp * .8, 3, s.phase * 1.1 + .9);
  const bodyD = `M0 0 L${V.top} 0 ${tail(hem)} L0 ${f(tie[1])} Z`;
  P.body.setAttribute('d', bodyD);
  P.shadow.setAttribute('d', bodyD);
  P.warm.setAttribute('d', bodyD);
  P.tier.setAttribute('d', `M0 0 L${V.tier} 0 ${tail(tierHem)} L0 ${f(tie[1] - 7)} Z`);

  const foldCurve = (x, i, end, depth) => {
    const wob = Math.sin(i * 1.7 + s.phase * .55) * (2.5 + 3 * s.gust);
    return line(bez([x, 0], [lerp(x, end[0], .18) + s.sway * 2 + wob, 52 - s.gust * 6], [lerp(x, end[0], .72) + s.sway * 6 + s.gust * 6 - wob, end[1] - depth - s.gust * 8], end));
  };
  P.folds.forEach((fold, i) => {
    const x = Math.pow((i + .15 + rnd(i * 5) * .7) / P.folds.length, 1.15) * V.top;
    const d = foldCurve(x, i, tie, 30);
    fold.forEach(p => p.setAttribute('d', d));
  });
  P.tierFolds.forEach((fold, i) => {
    const x = (i + .5 + rnd(i * 9) * .4) / P.tierFolds.length * V.tier;
    const d = foldCurve(x, i + 20, [tie[0] + 4, tie[1] - 7], 28);
    fold.forEach(p => p.setAttribute('d', d));
  });

  let tipY = tie[1] + 40;
  P.tails.forEach((T, j) => {
    const cfg = V.tails[j];
    const sw = s.swing * cfg.amp + (j ? s.lag * .05 : 0);
    const c = Math.cos(sw), sn = Math.sin(sw);
    const rot = ([x, y]) => [tie[0] + (x - V.tie[0]) * c - (y - V.tie[1]) * sn, tie[1] + (x - V.tie[0]) * sn + (y - V.tie[1]) * c];
    const start = rot([V.tie[0] + cfg.width * .5, V.tie[1] - 2]);
    const tailHem = ripple(start, rot(cfg.c1), rot(cfg.c2), rot(cfg.tip), s.amp * 1.3, 2, s.phase * 1.3 + j).map(([x, y]) => [Math.max(0, x), y]);
    const back = bez(rot(cfg.tip), rot([2, (cfg.tip[1] + V.tie[1]) / 2 + 8]), rot([0, V.tie[1] + 14]), [0, tie[1] - 4]).map(([x, y]) => [Math.max(0, x), y]);
    const tailD = `M0 ${f(tie[1] - 4)} L${f(start[0])} ${f(start[1])} ${tail(tailHem)} ${tail(back)} Z`;
    T.fill.setAttribute('d', tailD);
    T.warm.setAttribute('d', tailD);
    T.folds.forEach((fold, k) => {
      const tp = rot([cfg.tip[0] + 3 + k * 5, cfg.tip[1] - 6 - k * 12]);
      const d = line(bez(tie, rot([V.tie[0] + 6 + k * 6, V.tie[1] + 26]), rot([cfg.c2[0] - 8 - k * 5, cfg.c2[1] - 6]), tp));
      fold.forEach(p => p.setAttribute('d', d));
    });
    P.edges[2 + j].forEach(p => p.setAttribute('d', line(tailHem)));
    if (j === 0) { tipY = rot(cfg.tip)[1]; }
  });
  P.tailGrad.setAttribute('y1', f(tie[1] - 2));
  P.tailGrad.setAttribute('y2', f(tipY));
  [hem, tierHem].forEach((pts, i) => P.edges[i].forEach(p => p.setAttribute('d', line(pts))));

  [[hem, .22, 0], [hem, .58, 1], [hem, .83, 2], [hem, .4, 3]].forEach(([pts, t, i]) => {
    const p = pts[Math.round(t * (pts.length - 1))];
    const tw = .5 + .5 * Math.sin(s.time * (1.1 + i * .37) + i * 2.1 + s.seed);
    P.glints[i].setAttribute('cx', f(p[0]));
    P.glints[i].setAttribute('cy', f(p[1]));
    P.glints[i].setAttribute('opacity', f(Math.pow(tw, 3) * 100) / 100);
  });

  const [x, y] = tie;
  [[-60, 13], [-35, 11], [-12, 9], [18, 10], [42, 12], [70, 9]].forEach(([deg, L], i) => {
    const a = (deg + s.sway * 6) * Math.PI / 180, ex = x + 2 + Math.cos(a) * L, ey = y + Math.sin(a) * L;
    const d = `M${f(x + 2)} ${f(y)} Q${f(x + 2 + Math.cos(a - .25) * L * .6)} ${f(y + Math.sin(a - .25) * L * .6)} ${f(ex)} ${f(ey)}`;
    P.lobes[i].forEach(p => p.setAttribute('d', d));
  });
  const K = P.knot;
  [[3, 0], [6.6, -2.4], [6.2, 2.8]].forEach(([dx, dy], i) => K.pearls[i].setAttribute('transform', `translate(${f(x + dx)} ${f(y + dy)})`));
  const a = s.swing * 1.5 + s.sway * .08;
  const pts = [8, 13].map(L => [x + 4 + Math.sin(a) * L + Math.sin(a * 2) * 1.2, y + 2 + Math.cos(a) * L]);
  K.thread.setAttribute('d', `M${f(x + 3.5)} ${f(y + 2)} Q${f(pts[0][0] + 1.4)} ${f((y + 2 + pts[0][1]) / 2)} ${f(pts[0][0])} ${f(pts[0][1])} L${f(pts[1][0])} ${f(pts[1][1])}`);
  K.drops.forEach((d, i) => d.setAttribute('transform', `translate(${f(pts[i][0])} ${f(pts[i][1])})`));
}

function mountCornerVeils({ revealClass = 'revealed' } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = `position:fixed;left:0;top:0;width:100%;height:${H}px;z-index:50;pointer-events:none;overflow:visible;opacity:0;-webkit-mask-image:linear-gradient(180deg,#000 42%,transparent 72%);mask-image:linear-gradient(180deg,#000 42%,transparent 72%)`;
  const colDefs = el('defs', {}, svg);
  colDefs.innerHTML = `<linearGradient id="vcol" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="390" y2="0">
    <stop offset="0" stop-color="#fff"/><stop class="e" offset=".06" stop-color="#fff"/><stop class="m" offset=".12" stop-color="#fff"/><stop class="m" offset=".88" stop-color="#fff"/><stop class="e" offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#fff"/>
  </linearGradient>
  <mask id="vcolm" maskUnits="userSpaceOnUse" x="0" y="0" width="4000" height="${H}"><rect class="r" width="390" height="${H}" fill="url(#vcol)"/></mask>`;
  const colGrad = colDefs.querySelector('#vcol'), colRect = colDefs.querySelector('rect');
  const midStops = colDefs.querySelectorAll('.m');
  const wrap = el('g', { mask: 'url(#vcolm)' }, svg);
  const groups = [el('g', {}, wrap), el('g', {}, wrap)];
  const parts = groups.map((g, i) => build(el('g', {}, g), V, i));
  document.body.appendChild(svg);

  const state = [0, 1].map(i => ({ seed: i * 2.3, swing: 0, swingV: 0, sway: 0, lag: 0, gust: 0, amp: 1.6, phase: i, time: 0 }));
  let width = 0, unit = 1;
  function layout() {
    width = innerWidth;
    unit = Math.min(width, 480) / 390;
    svg.setAttribute('viewBox', `0 0 ${width} ${H}`);
    colGrad.setAttribute('x2', width);
    colRect.setAttribute('width', width);
    const edgeOff = Math.min(.2, 26 * unit / width), midOff = Math.min(.3, 44 * unit / width);
    colDefs.querySelectorAll('.e')[0].setAttribute('offset', edgeOff); colDefs.querySelectorAll('.e')[1].setAttribute('offset', 1 - edgeOff);
    midStops[0].setAttribute('offset', midOff); midStops[1].setAttribute('offset', 1 - midOff);
  }
  layout();
  addEventListener('resize', layout);

  let lastY = scrollY, speed = 0, compact = scrollY > innerHeight * .35 ? COMPACT : 1, fade = scrollY > innerHeight * .35 ? 0 : 1, enter = 0;
  let revealed = document.body.classList.contains(revealClass);
  new MutationObserver(() => { revealed = document.body.classList.contains(revealClass) || revealed; }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  function place() {
    const e = 1 - Math.pow(1 - enter, 3), k = compact * unit, drop = (1 - e) * -H * .7;
    groups[0].setAttribute('transform', `translate(-4 ${f(drop)}) scale(${k.toFixed(3)})`);
    groups[1].setAttribute('transform', `translate(${width + 4} ${f(drop)}) scale(${(-k).toFixed(3)} ${k.toFixed(3)})`);
    const open = Math.min(1, Math.max(0, (compact - COMPACT) / (1 - COMPACT)));
    svg.style.opacity = f(e * lerp(.8, 1, open) * 100) / 100;
    parts.forEach((P) => P.bodyG.setAttribute('opacity', f(fade * 100) / 100));
    midStops.forEach(m => m.setAttribute('stop-opacity', f(lerp(.22, 1, open) * 100) / 100));
  }

  if (reduce) {
    const settle = () => {
      if (!revealed) { return; }
      enter = 1;
      compact = scrollY > innerHeight * .35 ? COMPACT : 1;
      fade = scrollY > innerHeight * .35 ? 0 : 1;
      state.forEach((s, i) => draw(parts[i], V, s));
      place();
    };
    new MutationObserver(settle).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('scroll', settle, { passive: true });
    settle();
    return;
  }

  let last = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < FRAME_MS - 2) { return; }
    const dt = Math.min((now - (last || now)) / 1000, 1 / 20);
    last = now;
    const t = now / 1000 * V.speed;
    const y = scrollY, v = dt > 0 ? (y - lastY) / dt : 0;
    lastY = y;
    speed = lerp(speed, v, 1 - Math.exp(-dt * 6));
    const gustTarget = Math.tanh(Math.abs(speed) / 1500);
    compact = lerp(compact, y > innerHeight * .35 ? COMPACT : 1, 1 - Math.exp(-dt * 7));
    fade = lerp(fade, y > innerHeight * .35 ? 0 : 1, 1 - Math.exp(-dt * 7));
    if (revealed) { enter = Math.min(1, enter + dt / 1.3); }
    const e = 1 - Math.pow(1 - enter, 3);
    state.forEach((s, i) => {
      const w = .6 * Math.sin(t * .7 + s.seed) + .28 * Math.sin(t * 1.9 + s.seed * 2) + .12 * Math.sin(t * 3.3 + s.seed);
      s.lag = .6 * Math.sin((t - .45) * .7 + s.seed) + .28 * Math.sin((t - .45) * 1.9 + s.seed * 2);
      s.gust = lerp(s.gust, gustTarget, 1 - Math.exp(-dt * (gustTarget > s.gust ? 7 : 1.8)));
      s.sway = w;
      s.time = t;
      s.amp = 1.6 + .9 * Math.abs(w) + 4.2 * s.gust + (1 - e) * 2.5;
      s.phase += dt * V.speed * (1.7 + 4.5 * s.gust);
      const target = .1 * w + .34 * s.gust * Math.sign(speed || 1) + (1 - e) * .5;
      s.swingV += (-(s.swing - target) * 20 - s.swingV * 6.3) * dt;
      s.swing += s.swingV * dt;
      draw(parts[i], V, s);
    });
    place();
  }
  function run() {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; return; }
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  document.addEventListener('visibilitychange', run);
  run();
}
window.mountCornerVeils = mountCornerVeils;
})();
