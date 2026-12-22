import { useEffect, useRef, useState } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

const LABELS = [
  { id: 1, name: "Torus" },
  { id: 2, name: "Red" },
  { id: 3, name: "ADN" },
  { id: 4, name: "Gyro" },
  { id: 5, name: "Galaxia" },
]

export function ObjectPreview() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState(4)
  const modeRef = useRef(4)
  modeRef.current = mode

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        stencil: false,
      })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 100)
    camera.position.z = 6.2

    scene.add(new THREE.AmbientLight(0x88ccff, 0.5))
    const p1 = new THREE.PointLight(0x3dd6f5, 18, 25)
    p1.position.set(5, 5, 6)
    scene.add(p1)
    const p2 = new THREE.PointLight(0x6040ff, 14, 25)
    p2.position.set(-5, -4, -4)
    scene.add(p2)

    const root = new THREE.Group()
    root.scale.setScalar(0.85)
    scene.add(root)

    // 1. TorusKnot
    const g1 = new THREE.Group()
    g1.add(
      new THREE.Mesh(
        new THREE.TorusKnotGeometry(1.15, 0.34, 100, 18),
        new THREE.MeshStandardMaterial({ color: 0x16243a, metalness: 0.9, roughness: 0.16 })
      )
    )
    g1.add(
      new THREE.Mesh(
        new THREE.TorusKnotGeometry(1.17, 0.35, 64, 12),
        new THREE.MeshBasicMaterial({ color: 0x3dd6f5, wireframe: true, transparent: true, opacity: 0.28 })
      )
    )
    root.add(g1)

    // 2. Red de Nodos
    const g2 = new THREE.Group()
    const nodeCount = 38
    const nodePos: THREE.Vector3[] = []
    const pArr = new Float32Array(nodeCount * 3)
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(2 * Math.random() - 1)
      const theta = Math.random() * Math.PI * 2
      const r = 1.45 + Math.random() * 0.75
      const v = new THREE.Vector3(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi))
      nodePos.push(v)
      pArr[i * 3] = v.x; pArr[i * 3 + 1] = v.y; pArr[i * 3 + 2] = v.z
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3))
    g2.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x3dd6f5, size: 0.14 })))
    const lv: number[] = []
    for (let i = 0; i < nodeCount; i++)
      for (let j = i + 1; j < nodeCount; j++)
        if (nodePos[i].distanceTo(nodePos[j]) < 1.5) lv.push(nodePos[i].x, nodePos[i].y, nodePos[i].z, nodePos[j].x, nodePos[j].y, nodePos[j].z)
    const lGeo = new THREE.BufferGeometry()
    lGeo.setAttribute("position", new THREE.Float32BufferAttribute(lv, 3))
    g2.add(new THREE.LineSegments(lGeo, new THREE.LineBasicMaterial({ color: 0x6040ff, transparent: true, opacity: 0.5 })))
    root.add(g2)

    // 3. ADN
    const g3 = new THREE.Group()
    const dnaDotGeo = new THREE.SphereGeometry(0.08, 10, 10)
    const dnaA = new THREE.MeshBasicMaterial({ color: 0x3dd6f5 })
    const dnaB = new THREE.MeshBasicMaterial({ color: 0x6040ff })
    const rv: number[] = []
    for (let i = 0; i < 36; i++) {
      const f = i / 36
      const y = (f - 0.5) * 3.8
      const ang = f * Math.PI * 5
      const ax = Math.cos(ang) * 0.95, az = Math.sin(ang) * 0.95
      const bx = Math.cos(ang + Math.PI) * 0.95, bz = Math.sin(ang + Math.PI) * 0.95
      const a = new THREE.Mesh(dnaDotGeo, dnaA); a.position.set(ax, y, az)
      const b = new THREE.Mesh(dnaDotGeo, dnaB); b.position.set(bx, y, bz)
      g3.add(a, b)
      if (i % 2 === 0) rv.push(ax, y, az, bx, y, bz)
    }
    const rGeo = new THREE.BufferGeometry()
    rGeo.setAttribute("position", new THREE.Float32BufferAttribute(rv, 3))
    g3.add(new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: 0x33ffb5, transparent: true, opacity: 0.5 })))
    g3.rotation.z = 0.45
    root.add(g3)

    // 4. Gyro
    const g4 = new THREE.Group()
    const gyros: { mesh: THREE.Mesh; rx: number; ry: number; rz: number }[] = []
    ;[
      { r: 1.95, tube: 0.065, color: 0x1a2c47, edge: 0x3dd6f5, rx: 0.35, ry: 0.2, rz: 0.1 },
      { r: 1.55, tube: 0.055, color: 0x1b2640, edge: 0x6040ff, rx: -0.25, ry: 0.4, rz: 0.2 },
      { r: 1.15, tube: 0.048, color: 0x162f3b, edge: 0x33ffb5, rx: 0.5, ry: -0.35, rz: 0.15 },
    ].forEach((s) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(s.r, s.tube, 14, 72),
        new THREE.MeshStandardMaterial({ color: s.color, metalness: 0.9, roughness: 0.15 })
      )
      m.add(new THREE.Mesh(new THREE.TorusGeometry(s.r + s.tube * 0.9, 0.012, 8, 72), new THREE.MeshBasicMaterial({ color: s.edge, transparent: true, opacity: 0.75 })))
      g4.add(m)
      gyros.push({ mesh: m, rx: s.rx, ry: s.ry, rz: s.rz })
    })
    const gCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0x3dd6f5, emissive: 0x3dd6f5, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.1 })
    )
    g4.add(gCore)
    root.add(g4)

    // 5. Galaxia
    const g5 = new THREE.Group()
    const galCount = 900
    const galPos = new Float32Array(galCount * 3)
    const galCol = new Float32Array(galCount * 3)
    const cC = new THREE.Color(0x3dd6f5), cI = new THREE.Color(0x6040ff), cT = new THREE.Color(0x33ffb5)
    for (let i = 0; i < galCount; i++) {
      const r = Math.pow(Math.random(), 0.75) * 2.8
      const branch = (i % 3) * ((Math.PI * 2) / 3)
      const spin = r * 1.7
      const rnd = () => (Math.random() - 0.5) * 0.3 * (1 + r * 0.25)
      galPos[i * 3] = Math.cos(branch + spin) * r + rnd()
      galPos[i * 3 + 1] = (Math.random() - 0.5) * 0.22 * (1 - r / 3.4)
      galPos[i * 3 + 2] = Math.sin(branch + spin) * r + rnd()
      const mx = cC.clone().lerp(i % 2 === 0 ? cI : cT, r / 2.8)
      galCol[i * 3] = mx.r; galCol[i * 3 + 1] = mx.g; galCol[i * 3 + 2] = mx.b
    }
    const galGeo = new THREE.BufferGeometry()
    galGeo.setAttribute("position", new THREE.BufferAttribute(galPos, 3))
    galGeo.setAttribute("color", new THREE.BufferAttribute(galCol, 3))
    g5.add(new THREE.Points(galGeo, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })))
    g5.rotation.x = 0.55
    root.add(g5)

    const groups = [g1, g2, g3, g4, g5]

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth
      const h = Math.max(container.clientHeight, 1)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(container)

    let visible = false
    const io = new IntersectionObserver((en) => { visible = en[0]?.isIntersecting ?? false }, { threshold: 0.01 })
    io.observe(container)

    let raf = 0
    let last = 0
    const start = performance.now()
    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)
      if (!visible || document.hidden) return
      if (now - last < FRAME_MS) return
      last = now
      const t = (now - start) * 0.001
      const active = modeRef.current
      groups.forEach((g, idx) => { g.visible = idx + 1 === active })
      if (active === 1) { g1.rotation.y = t * 0.4; g1.rotation.x = t * 0.25 }
      else if (active === 2) { g2.rotation.y = t * 0.25; g2.rotation.x = Math.sin(t * 0.3) * 0.2 }
      else if (active === 3) { g3.rotation.y = t * 0.55 }
      else if (active === 4) {
        gyros.forEach((r) => { r.mesh.rotation.x = t * r.rx; r.mesh.rotation.y = t * r.ry; r.mesh.rotation.z = t * r.rz })
        gCore.rotation.y = -t * 0.8; gCore.rotation.x = t * 0.5
      } else if (active === 5) { g5.rotation.y = t * 0.25 }
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className="flex flex-col items-center mb-6">
      <div className="flex flex-wrap justify-center gap-1 glass px-2 py-1 rounded-full border border-white/15 mb-3">
        {LABELS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
              mode === item.id
                ? "bg-primary text-primary-foreground shadow-[0_0_12px_rgba(61,214,245,0.5)]"
                : "text-white/60 hover:text-white hover:bg-white/10"
            }`}
          >
            {item.id} · {item.name}
          </button>
        ))}
      </div>
      <div ref={containerRef} className="w-[240px] h-[200px] md:w-[280px] md:h-[220px]" aria-hidden="true" />
    </div>
  )
}
