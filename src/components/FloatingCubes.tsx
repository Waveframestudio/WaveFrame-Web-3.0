import { useEffect, useRef } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

/**
 * Modular 3x3x3 floating dark metallic cubes with cyan edges.
 * Auto-pauses via IntersectionObserver when scrolled out of view.
 */
export function FloatingCubes() {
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
    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    )
    camera.position.z = isMobile ? 8.2 : 7.0

    scene.add(new THREE.AmbientLight(0x88ccff, 0.45))
    const p1 = new THREE.PointLight(0x3dd6f5, 18, 25)
    p1.position.set(5, 5, 6)
    scene.add(p1)
    const p2 = new THREE.PointLight(0x6040ff, 14, 25)
    p2.position.set(-5, -4, -4)
    scene.add(p2)

    const group = new THREE.Group()
    group.scale.setScalar(isMobile ? 1.08 : 1.25)
    scene.add(group)

    const cubes: { mesh: THREE.Mesh; base: THREE.Vector3; phase: number }[] = []
    const cubeGeo = new THREE.BoxGeometry(0.56, 0.56, 0.56)
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0x182b46,
      metalness: 0.85,
      roughness: 0.18,
      transparent: true,
      opacity: 0.88,
    })
    const edgeGeo = new THREE.EdgesGeometry(cubeGeo)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x3dd6f5, transparent: true, opacity: 0.75 })

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const mesh = new THREE.Mesh(cubeGeo, cubeMat)
          mesh.add(new THREE.LineSegments(edgeGeo, edgeMat))
          const base = new THREE.Vector3(x * 0.76, y * 0.76, z * 0.76)
          mesh.position.copy(base)
          group.add(mesh)
          cubes.push({ mesh, base, phase: x * 0.7 + y * 1.1 + z * 0.5 })
        }
      }
    }

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth
      const h = Math.max(container.clientHeight, 1)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(container)

    let visible = false
    const io = new IntersectionObserver(
      (en) => { visible = en[0]?.isIntersecting ?? false },
      { threshold: 0.01 }
    )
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
      group.rotation.y = t * 0.26
      group.rotation.x = Math.sin(t * 0.35) * 0.25 + 0.3
      for (const c of cubes) {
        const s = 1 + Math.sin(t * 1.4 + c.phase) * 0.24
        c.mesh.position.copy(c.base).multiplyScalar(s)
      }
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      cubeGeo.dispose()
      cubeMat.dispose()
      edgeGeo.dispose()
      edgeMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
}
