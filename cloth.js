import {
  CanvasTexture, Color, DirectionalLight, DoubleSide, HemisphereLight, MathUtils, Mesh, MeshPhysicalMaterial,
  PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three'

const FOV = 30
const DIST = 10

function veilTexture() {
  const W = 1024
  const H = 1800
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const lace = H * 0.86
  g.fillStyle = 'rgba(248, 243, 234, .3)'
  g.fillRect(0, 0, W, lace)
  const pearl = (x, y, r) => {
    g.fillStyle = 'rgba(90, 72, 50, .12)'
    g.beginPath()
    g.arc(x + r * 0.25, y + r * 0.35, r, 0, Math.PI * 2)
    g.fill()
    const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r)
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.55, 'rgba(244, 238, 226, .95)')
    grad.addColorStop(1, 'rgba(228, 218, 200, .95)')
    g.fillStyle = grad
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = 'rgba(255, 255, 255, .95)'
    g.beginPath()
    g.arc(x - r * 0.38, y - r * 0.4, r * 0.28, 0, Math.PI * 2)
    g.fill()
  }
  const scallops = 11
  const sw = W / scallops
  const edgeTop = lace + (H - lace) * 0.62
  g.fillStyle = 'rgba(248, 243, 234, .4)'
  g.beginPath()
  g.moveTo(0, lace)
  g.lineTo(0, edgeTop)
  for (let i = 0; i < scallops; i++) {
    g.quadraticCurveTo(i * sw + sw / 2, H - 10, (i + 1) * sw, edgeTop)
  }
  g.lineTo(W, lace)
  g.closePath()
  g.fill()
  g.shadowColor = 'rgba(30, 22, 14, .45)'
  g.shadowBlur = 3
  g.shadowOffsetY = 1.5
  g.strokeStyle = 'rgba(255, 255, 255, .92)'
  g.lineWidth = 3
  for (let i = 0; i < scallops; i++) {
    const cx = i * sw + sw / 2
    const cy = lace + (H - lace) * 0.48
    for (let k = 0; k < 8; k++) {
      g.save()
      g.translate(cx, cy)
      g.rotate((k / 8) * Math.PI * 2)
      g.beginPath()
      g.ellipse(0, -sw * 0.17, sw * 0.06, sw * 0.13, 0, 0, Math.PI * 2)
      g.stroke()
      g.restore()
    }
    g.beginPath()
    g.arc(cx, cy, sw * 0.05, 0, Math.PI * 2)
    g.stroke()
  }
  g.lineWidth = 3
  g.strokeStyle = 'rgba(255, 255, 255, .95)'
  g.beginPath()
  g.moveTo(0, edgeTop)
  for (let i = 0; i < scallops; i++) {
    g.quadraticCurveTo(i * sw + sw / 2, H - 10, (i + 1) * sw, edgeTop)
  }
  g.stroke()
  for (let i = 0; i < scallops; i++) {
    for (let p = 0; p < 9; p++) {
      const t = (p + 0.5) / 9
      const x0 = i * sw
      const qx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + sw / 2) + t * t * (x0 + sw)
      const qy = (1 - t) * (1 - t) * edgeTop + 2 * (1 - t) * t * (H - 10) + t * t * edgeTop
      pearl(qx, qy, 6.5)
    }
  }
  g.shadowColor = 'transparent'
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function velvetTexture(fringeRatio = 0.9) {
  const W = 512
  const H = fringeRatio < 0.8 ? 400 : 1600
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const fringeTop = H * fringeRatio
  const grad = g.createLinearGradient(0, 0, 0, fringeTop)
  grad.addColorStop(0, '#03120c')
  grad.addColorStop(0.55, '#0b3d2e')
  grad.addColorStop(1, '#052e16')
  g.fillStyle = grad
  g.fillRect(0, 0, W, fringeTop)
  const img = g.getImageData(0, 0, W, fringeTop)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14
    img.data[i] += n
    img.data[i + 1] += n * 0.4
    img.data[i + 2] += n * 0.5
  }
  g.putImageData(img, 0, 0)
  g.strokeStyle = 'rgba(214, 170, 92, .16)'
  g.lineWidth = 2
  for (let y = 60; fringeRatio > 0.8 && y < fringeTop - 80; y += 150) {
    for (let x = 0; x < W; x += 128) {
      const cx = x + ((y / 150) % 2) * 64
      g.beginPath()
      g.moveTo(cx, y - 40)
      g.bezierCurveTo(cx + 34, y - 10, cx + 34, y + 20, cx, y + 44)
      g.bezierCurveTo(cx - 34, y + 20, cx - 34, y - 10, cx, y - 40)
      g.stroke()
    }
  }
  const braid = g.createLinearGradient(0, fringeTop - 40, 0, fringeTop)
  braid.addColorStop(0, '#7a5416')
  braid.addColorStop(0.5, '#f2d48c')
  braid.addColorStop(1, '#8a6220')
  g.fillStyle = braid
  g.fillRect(0, fringeTop - 40, W, 40)
  g.fillStyle = 'rgba(90, 60, 14, .55)'
  for (let x = 0; x < W; x += 12) {
    g.fillRect(x, fringeTop - 34, 3, 28)
  }
  for (let x = 2; x < W; x += 5) {
    const len = H - fringeTop - 6 - Math.random() * 20
    const fg = g.createLinearGradient(0, fringeTop, 0, fringeTop + len)
    fg.addColorStop(0, '#e6c27a')
    fg.addColorStop(0.7, '#b08436')
    fg.addColorStop(1, 'rgba(150, 110, 40, 0)')
    g.fillStyle = fg
    g.fillRect(x, fringeTop, 2.2, len)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Tulle reads as fabric only where folds are seen edge-on, so opacity rises with the grazing angle.
function tulle(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'float fres = pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 1.6 );\n diffuseColor.a = clamp( diffuseColor.a * ( 1.0 + 4.5 * fres ) + 0.12 * fres, 0.0, 0.92 );\n#include <opaque_fragment>',
    )
  }
  return material
}

// Velvet pile catches light at grazing angles, so pleat flanks glow while faces stay deep.
function velvet(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'float rim = pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 2.6 );\n outgoingLight = outgoingLight * ( 0.78 + 0.22 * ( 1.0 - rim ) ) + vec3( 0.55, 0.13, 0.18 ) * rim * 0.55;\n#include <opaque_fragment>',
    )
  }
  return material
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function mountCloth({ host, mode = 'veil', slow = 1 }) {
  const isVeil = mode === 'veil'
  const canvas = document.createElement('canvas')
  canvas.className = 'cloth-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  host.appendChild(canvas)
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  scene.add(new HemisphereLight(0xffffff, isVeil ? 0xb8a890 : 0x1a0508, isVeil ? 1.15 : 0.4))
  const key = new DirectionalLight(isVeil ? 0xfff6e6 : 0xffe0b0, isVeil ? 1.5 : 2.6)
  if (isVeil) {
    key.position.set(-3, 4, 6)
  } else {
    key.position.set(-7, 3, 3)
  }
  scene.add(key)
  const rim = new DirectionalLight(isVeil ? 0xffffff : 0xff9a7a, isVeil ? 0.5 : 1.2)
  rim.position.set(4, -2, 3)
  scene.add(rim)

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100)
  camera.position.set(0, 0, DIST)
  const tanHalf = Math.tan(MathUtils.degToRad(FOV / 2))

  const panels = []
  let viewW = 0
  let viewH = 0

  function makePanel(side, valance = false) {
    const NX = isVeil ? 36 : valance ? 56 : 40
    const NY = isVeil ? 50 : valance ? 7 : 26
    const geometry = new PlaneGeometry(1, 1, NX - 1, NY - 1)
    const material = isVeil
      ? tulle(new MeshPhysicalMaterial({ map: veilTexture(), transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.55, sheen: 1, sheenRoughness: 0.4, sheenColor: new Color(0xffffff), emissive: new Color(0x645c50) }))
      : velvet(new MeshPhysicalMaterial({ map: velvetTexture(valance ? 0.7 : 0.9), transparent: true, side: DoubleSide, roughness: 0.88, sheen: 1, sheenRoughness: 0.32, sheenColor: new Color(0xd86a78) }))
    const mesh = new Mesh(geometry, material)
    scene.add(mesh)
    let backMesh = null
    if (isVeil) {
      backMesh = new Mesh(geometry, tulle(material.clone()))
      backMesh.material.opacity = 0.45
      backMesh.renderOrder = -1
      scene.add(backMesh)
    }
    const count = NX * NY
    return { side, valance, NX, NY, geometry, mesh, backMesh, pos: new Float32Array(count * 3), prev: new Float32Array(count * 3), pin: new Float32Array(count * 3), pinned: new Uint8Array(count), links: [] }
  }

  if (isVeil) {
    panels.push(makePanel(0))
  } else {
    panels.push(makePanel(-1), makePanel(1), makePanel(0, true))
  }

  const state = { phase: 'enter', t: 0, gather: isVeil ? 0.9 : 1, liftT: 0 }

  function restLayout(p) {
    const { NX, NY } = p
    if (p.valance) {
      const clothW = viewW * 1.12
      const clothH = viewH * 0.17
      const top = viewH / 2 + viewH * 0.01
      return { clothW, clothH, top, x0: -clothW / 2, dx: clothW / (NX - 1), dy: clothH / (NY - 1), NX, NY }
    }
    const clothW = isVeil ? viewW * 1.56 : viewW * 0.76
    const clothH = viewH * (isVeil ? 0.76 : 1.04)
    const top = viewH / 2 + viewH * (isVeil ? 0.1 : 0.03)
    const x0 = isVeil ? -clothW / 2 : p.side < 0 ? -viewW / 2 - viewW * 0.13 : viewW / 2 + viewW * 0.13 - clothW
    return { clothW, clothH, top, x0, dx: clothW / (NX - 1), dy: clothH / (NY - 1), NX, NY }
  }

  function pinTarget(p, ix, L, gather, liftY) {
    const u = ix / (L.NX - 1)
    if (p.valance) {
      return [L.x0 + u * L.clothW, L.top, 0.6 + 0.2 * Math.sin(u * Math.PI * 26)]
    }
    if (isVeil) {
      const x = (u - 0.5) * L.clothW * gather
      const approach = state.phase === 'lift' ? 1.4 * MathUtils.smoothstep(state.liftT, 0, 0.4) : 0
      return [x * (1 + approach * 0.08), L.top + liftY - approach * 0.25, 0.25 * Math.sin(u * Math.PI) + 0.9 * Math.sin(u * Math.PI * 5) + approach]
    }
    const outer = p.side < 0 ? L.x0 : L.x0 + L.clothW
    const inner = p.side < 0 ? L.x0 + L.clothW : L.x0
    const span = (inner - outer) * gather
    const x = outer + span * (p.side < 0 ? u : 1 - u)
    return [x, L.top + liftY, (0.2 + (1 - gather) * 0.55) * Math.sin(u * Math.PI * 14)]
  }

  function build(p) {
    const L = restLayout(p)
    p.L = L
    p.links.length = 0
    const { NX, NY } = L
    const startY = state.phase === 'enter' ? viewH * 1.15 : 0
    for (let iy = 0; iy < NY; iy++) {
      for (let ix = 0; ix < NX; ix++) {
        const i = iy * NX + ix
        const x = isVeil ? (ix / (NX - 1) - 0.5) * L.clothW : L.x0 + ix * L.dx
        const z0 = p.valance ? 0.6 : 0
        const y = L.top - iy * L.dy + startY
        p.pos.set([x, y, z0], i * 3)
        p.prev.set([x, y, z0], i * 3)
        p.pinned[i] = iy === 0 ? 1 : 0
      }
    }
    const link = (a, b, stiff) => {
      const d = Math.hypot(p.pos[a * 3] - p.pos[b * 3], p.pos[a * 3 + 1] - p.pos[b * 3 + 1])
      p.links.push(a, b, d, stiff)
    }
    for (let iy = 0; iy < NY; iy++) {
      for (let ix = 0; ix < NX; ix++) {
        const i = iy * NX + ix
        if (ix < NX - 1) link(i, i + 1, 1)
        if (iy < NY - 1) link(i, i + NX, 1)
        if (ix < NX - 1 && iy < NY - 1) {
          link(i, i + NX + 1, 0.5)
          link(i + 1, i + NX, 0.5)
        }
        if (iy < NY - 2) link(i, i + 2 * NX, isVeil ? 0.25 : 0.6)
        if (ix < NX - 2) link(i, i + 2, isVeil ? 0.25 : 0.4)
      }
    }
    p.links = Float32Array.from(p.links)
  }

  function layout() {
    const w = host.clientWidth || innerWidth
    const h = host.clientHeight || innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    viewH = 2 * DIST * tanHalf
    viewW = viewH * camera.aspect
    panels.forEach(build)
    if (isVeil) {
      panels.forEach((p) => {
        if (p.backMesh) {
          p.backMesh.position.set(p.L.clothW / 14, 0, -0.35)
          p.backMesh.scale.set(1.04, 1.1, 1)
        }
        const map = p.mesh.material.map
        map.wrapS = RepeatWrapping
        map.repeat.x = Math.max(1, Math.round((p.L.clothW / p.L.clothH) / (1024 / 1800)))
        map.needsUpdate = true
      })
    }
  }

  const poke = { on: false, x: 0, y: 0, power: 0 }
  function toWorld(clientX, clientY) {
    const r = canvas.getBoundingClientRect()
    return [((clientX - r.left) / r.width - 0.5) * viewW, -((clientY - r.top) / r.height - 0.5) * viewH]
  }

  function step(p, dt, time, iterations) {
    const { pos, prev, pinned, links, L } = p
    const n = pinned.length
    const gust = 0.55 + 0.45 * Math.sin(time * 0.37) * Math.sin(time * 0.23 + 1.3)
    const lifting = state.phase === 'lift'
    const liftY = lifting && isVeil ? Math.pow(Math.max(0, state.liftT - 0.55), 2) * viewH * 3 : 0
    const pleatAmp = 0.26 + (1 - state.gather) * 0.5
    for (let ix = 0; ix < L.NX; ix++) {
      const [tx, ty, tz] = pinTarget(p, ix, L, state.gather, liftY)
      const i = ix * 3
      p.pin[i] = tx
      p.pin[i + 1] = ty
      p.pin[i + 2] = tz
    }
    const g = isVeil ? -3.2 : -9
    const damp = isVeil ? 0.985 : 0.97
    const windScale = isVeil ? 1 : 0.35
    for (let i = 0; i < n; i++) {
      const k = i * 3
      if (pinned[i]) {
        const ix = i % L.NX
        const follow = state.phase === 'enter' ? 0.06 : 0.25
        pos[k] += (p.pin[ix * 3] - pos[k]) * follow
        pos[k + 1] += (p.pin[ix * 3 + 1] - pos[k + 1]) * follow
        pos[k + 2] += (p.pin[ix * 3 + 2] - pos[k + 2]) * follow
        prev[k] = pos[k]
        prev[k + 1] = pos[k + 1]
        prev[k + 2] = pos[k + 2]
        continue
      }
      const x = pos[k]
      const y = pos[k + 1]
      const row = Math.floor(i / L.NX) / (L.NY - 1)
      let ax = windScale * gust * (0.9 * Math.sin(y * 0.55 - time * 1.3) + 0.5 * Math.sin(x * 0.8 + time * 0.9))
      let ay = g
      let az = windScale * gust * row * (2.4 * Math.sin(x * 0.7 + y * 0.4 - time * 1.7) + 1.2 * Math.sin(-x * 1.3 + time * 2.3))
      if (p.valance) {
        const u = (i % L.NX) / (L.NX - 1)
        const swag = Math.pow(Math.abs(Math.sin(u * Math.PI * 3)), 0.6)
        az += 60 * (0.6 + 0.2 * Math.sin(u * Math.PI * 26) * (1 - row * 0.3) - pos[k + 2])
        ay -= 10 * swag * row
      } else if (!isVeil) {
        const u = (i % L.NX) / (L.NX - 1)
        const warp = u + 0.025 * Math.sin(u * Math.PI * 5 + p.side)
        const depth = pleatAmp * (0.75 + 0.45 * Math.sin(u * Math.PI * 3.3 + p.side * 1.7))
        az += 60 * (depth * Math.sin(warp * Math.PI * 14) - pos[k + 2])
        const tie = (1 - state.gather) / 0.64
        if (tie > 0.05) {
          const outerX = p.side < 0 ? -viewW / 2 + viewW * 0.12 : viewW / 2 - viewW * 0.12
          const band = Math.exp(-((row - 0.6) ** 2) / 0.02)
          ax += 140 * tie * band * (outerX - x)
        }
      }
      if (isVeil && !lifting) {
        const restX = ((i % L.NX) / (L.NX - 1) - 0.5) * L.clothW * state.gather
        ax = ax * 0.5 + 7 * row * (restX - x)
        const u = (i % L.NX) / (L.NX - 1)
        const warp = u + 0.05 * Math.sin(u * Math.PI * 3 + row * 2.1) + 0.07 * row
        const swell = 0.7 + 0.3 * Math.sin(u * Math.PI * 2.3 + row * 1.7)
        const foldZ = swell * (Math.sin(warp * Math.PI * 5 + 0.4) + 0.45 * Math.sin(warp * Math.PI * 11 + 1.3 + row * 1.2))
        az += 24 * ((0.3 + 0.45 * row) * foldZ - pos[k + 2]) * (0.5 + 0.5 * row)
      }
      if (lifting && isVeil) {
        const u = (i % L.NX) / (L.NX - 1)
        const t = Math.max(0, (state.liftT - 0.24 * Math.pow(1 - u, 1.5)) / 0.76)
        const center = 0.55 + 0.45 * Math.exp(-((x / (viewW * 0.4)) ** 2))
        const lower = 0.35 + 0.65 * row * row
        const billow = MathUtils.smoothstep(t, 0, 0.12) * (1 - MathUtils.smoothstep(t, 0.55, 0.85))
        const away = MathUtils.smoothstep(t, 0.5, 1)
        ay += (9 * center * lower + 2.5) * billow + 13 * away
        az += 15 * lower * center * billow * (0.75 + 0.25 * Math.sin(x * 1.3 + time * 3))
        ax += 2.5 * billow * Math.sin(y * 0.9 + time * 2.1)
      }
      if (poke.on && poke.power > 0) {
        const d2 = (x - poke.x) ** 2 + (y - poke.y) ** 2
        const f = Math.exp(-d2 / 1.1) * poke.power
        az += 40 * f
        ax += (x - poke.x) * 10 * f
        ay += (y - poke.y) * 10 * f
      }
      const vx = (pos[k] - prev[k]) * damp
      const vy = (pos[k + 1] - prev[k + 1]) * damp
      const vz = (pos[k + 2] - prev[k + 2]) * damp
      prev[k] = pos[k]
      prev[k + 1] = pos[k + 1]
      prev[k + 2] = pos[k + 2]
      pos[k] += vx + ax * dt * dt
      pos[k + 1] += vy + ay * dt * dt
      pos[k + 2] += vz + az * dt * dt
      if (isVeil && pos[k + 2] < -0.4) {
        pos[k + 2] = -0.4
      }
      if (isVeil && pos[k + 2] > 3.2) {
        pos[k + 2] = 3.2
      }
    }
    for (let it = 0; it < iterations; it++) {
      for (let j = 0; j < links.length; j += 4) {
        const a = links[j] * 3
        const b = links[j + 1] * 3
        const dx = pos[b] - pos[a]
        const dy = pos[b + 1] - pos[a + 1]
        const dz = pos[b + 2] - pos[a + 2]
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const diff = ((d - links[j + 2]) / d) * 0.5 * links[j + 3]
        const wa = pinned[links[j]] ? 0 : 1
        const wb = pinned[links[j + 1]] ? 0 : 1
        const sum = wa + wb || 1
        pos[a] += dx * diff * (2 * wa / sum)
        pos[a + 1] += dy * diff * (2 * wa / sum)
        pos[a + 2] += dz * diff * (2 * wa / sum)
        pos[b] -= dx * diff * (2 * wb / sum)
        pos[b + 1] -= dy * diff * (2 * wb / sum)
        pos[b + 2] -= dz * diff * (2 * wb / sum)
      }
    }
  }

  function upload(p) {
    const attr = p.geometry.attributes.position
    attr.array.set(p.pos)
    attr.needsUpdate = true
    p.geometry.computeVertexNormals()
    p.geometry.computeBoundingSphere()
  }

  let raf = 0
  let last = 0
  let simTime = 0
  let visible = true
  let disposed = false
  let lastDraw = 0
  const listeners = []

  function frame(now) {
    if (disposed) {
      return
    }
    raf = requestAnimationFrame(frame)
    if (!visible) {
      last = now
      return
    }
    const idle = (state.phase === 'idle' || state.phase === 'framed') && !poke.on
    if (idle && now - lastDraw < 33) {
      return
    }
    lastDraw = now
    const real = Math.min(0.05, (now - (last || now)) / 1000)
    last = now
    const dt = real / slow
    simTime += dt
    state.t += dt
    if (state.phase === 'enter' && state.t > 1.6) {
      state.phase = 'idle'
    }
    if (state.phase === 'lift') {
      state.liftT += dt / (isVeil ? 3.2 : 1.4)
      if (!isVeil) {
        state.gather = MathUtils.lerp(1, 0.36, easeInOut(Math.min(1, state.liftT)))
      }
      if (state.liftT >= 1) {
        state.phase = isVeil ? 'gone' : 'framed'
        listeners.forEach((fn) => fn(state.phase))
      }
    }
    if (poke.power > 0 && !poke.on) {
      poke.power = Math.max(0, poke.power - dt * 3)
    }
    const busy = state.phase === 'enter' || state.phase === 'lift' || poke.on
    const sub = busy && isVeil ? 2 : 1
    const iterations = busy ? 3 : 2
    if (isVeil && state.phase === 'lift') {
      const fade = 1 - MathUtils.smoothstep(state.liftT, 0.68, 1)
      panels.forEach((p) => {
        p.mesh.material.opacity = fade
        if (p.backMesh) {
          p.backMesh.material.opacity = fade * 0.45
        }
      })
    }
    for (const p of panels) {
      for (let s = 0; s < sub; s++) {
        step(p, dt / sub, simTime, iterations)
      }
      upload(p)
    }
    renderer.render(scene, camera)
    window.__cloth = { phase: state.phase, frames: (window.__cloth?.frames || 0) + 1 }
  }

  layout()
  panels.forEach(upload)
  const ready = renderer.compileAsync(scene, camera).then(() => {
    canvas.classList.add('on')
    raf = requestAnimationFrame(frame)
  })

  const onResize = () => layout()
  addEventListener('resize', onResize)
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
  io.observe(host)
  const onVis = () => { visible = !document.hidden }
  document.addEventListener('visibilitychange', onVis)

  function pointer(e) {
    if (state.phase !== 'idle' && state.phase !== 'framed') {
      return
    }
    const [x, y] = toWorld(e.clientX, e.clientY)
    poke.x = x
    poke.y = y
    poke.on = e.type !== 'pointerup' && e.type !== 'pointerleave'
    if (e.type === 'pointerdown') {
      poke.power = 1
    }
  }
  ;['pointerdown', 'pointermove', 'pointerup', 'pointerleave'].forEach((t) => host.addEventListener(t, pointer))

  canvas.addEventListener('webglcontextlost', () => {
    console.warn('[3d] fallback: webgl context lost')
    dispose()
    listeners.forEach((fn) => fn('lost'))
  })

  function dispose() {
    disposed = true
    cancelAnimationFrame(raf)
    removeEventListener('resize', onResize)
    io.disconnect()
    document.removeEventListener('visibilitychange', onVis)
    panels.forEach((p) => {
      p.geometry.dispose()
      p.mesh.material.map?.dispose()
      p.mesh.material.dispose()
      p.backMesh?.material.dispose()
    })
    renderer.dispose()
  }

  return {
    ready,
    open() {
      if (state.phase === 'lift' || state.phase === 'gone' || state.phase === 'framed') {
        return
      }
      poke.on = false
      state.phase = 'lift'
      state.liftT = 0
    },
    onPhase(fn) { listeners.push(fn) },
    snapshot() {
      renderer.render(scene, camera)
      return canvas.toDataURL('image/png')
    },
    dispose,
    canvas,
  }
}

export const clothFallbackReason = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return 'reduced-motion'
  }
  const probe = document.createElement('canvas')
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) {
    return 'no-webgl'
  }
  return ''
}
