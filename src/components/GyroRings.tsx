import { useEffect, useRef } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

/**
 * Gimballed 3D Gyroscope rings (dark chrome + neon cyan/indigo/teal edges) with glowing core.
 * Auto-pauses via IntersectionObserver when scrolled out of view.
 */
export function GyroRings() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const isMobile = window.innerWidth < 768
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
    camera.position.z = isMobile ? 6.6 : 5.8

    scene.add(new THREE.AmbientLight(0x88ccff, 0.5))
    const p1 = new THREE.PointLight(0x3dd6f5, 20, 25)
    p1.position.set(5, 5, 6)
    scene.add(p1)
    const p2 = new THREE.PointLight(0x6040ff, 16, 25)
    p2.position.set(-5, -4, -4)
    scene.add(p2)

    const group = new THREE.Group()
    group.scale.setScalar(isMobile ? 0.68 : 0.85)
    scene.add(group)

    const gyros: { mesh: THREE.Mesh; rx: number; ry: number; rz: number }[] = []
    ;[
      { r: 2.35, tube: 0.055, color: 0x16243a, edge: 0xe8fbff, rx: 0.2, ry: -0.35, rz: 0.15 },
      { r: 1.98, tube: 0.082, color: 0x1a2e4d, edge: 0x3dd6f5, rx: 0.42, ry: 0.26, rz: 0.12 },
      { r: 1.54, tube: 0.072, color: 0x1c2544, edge: 0x6040ff, rx: -0.32, ry: 0.48, rz: 0.22 },
      { r: 1.12, tube: 0.062, color: 0x153642, edge: 0x33ffb5, rx: 0.58, ry: -0.4, rz: 0.18 },
    ].forEach((s) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(s.r, s.tube, 16, 84),
        new THREE.MeshStandardMaterial({ color: s.color, metalness: 0.92, roughness: 0.12 })
      )
      m.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(s.r + s.tube * 0.95, 0.022, 8, 84),
          new THREE.MeshBasicMaterial({ color: s.edge, transparent: true, opacity: 0.95 })
        )
      )
      m.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(s.r - s.tube * 0.95, 0.014, 8, 84),
          new THREE.MeshBasicMaterial({ color: s.edge, transparent: true, opacity: 0.65 })
        )
      )
      group.add(m)
      gyros.push({ mesh: m, rx: s.rx, ry: s.ry, rz: s.rz })
    })

    const gCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0x3dd6f5,
        emissive: 0x3dd6f5,
        emissiveIntensity: 1.25,
        metalness: 0.9,
        roughness: 0.08,
      })
    )
    gCore.add(
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.72, 0),
        new THREE.MeshBasicMaterial({ color: 0x33ffb5, wireframe: true, transparent: true, opacity: 0.65 })
      )
    )
    group.add(gCore)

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
      gyros.forEach((r) => {
        r.mesh.rotation.x = t * r.rx
        r.mesh.rotation.y = t * r.ry
        r.mesh.rotation.z = t * r.rz
      })
      gCore.rotation.y = -t * 0.8
      gCore.rotation.x = t * 0.5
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

  return <div ref={containerRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
}
