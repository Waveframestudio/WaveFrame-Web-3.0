import { useEffect, useRef } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

/**
 * Obsidian-chrome 3D TorusKnot with glowing cyan wireframe overlay.
 * Auto-pauses via IntersectionObserver when scrolled out of view.
 */
export function HeroTorus() {
  const containerRef = useRef<HTMLDivElement>(null)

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
    camera.position.z = 5.6

    scene.add(new THREE.AmbientLight(0x88ccff, 0.5))
    const p1 = new THREE.PointLight(0x3dd6f5, 22, 25)
    p1.position.set(5, 5, 6)
    scene.add(p1)
    const p2 = new THREE.PointLight(0x6040ff, 16, 25)
    p2.position.set(-5, -4, -4)
    scene.add(p2)

    const group = new THREE.Group()
    group.scale.setScalar(0.82)
    scene.add(group)

    const geo1 = new THREE.TorusKnotGeometry(1.15, 0.34, 100, 18)
    const mat1 = new THREE.MeshStandardMaterial({ color: 0x16243a, metalness: 0.92, roughness: 0.14 })
    group.add(new THREE.Mesh(geo1, mat1))

    const geo2 = new THREE.TorusKnotGeometry(1.18, 0.36, 64, 12)
    const mat2 = new THREE.MeshBasicMaterial({ color: 0x3dd6f5, wireframe: true, transparent: true, opacity: 0.32 })
    group.add(new THREE.Mesh(geo2, mat2))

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
      group.rotation.y = t * 0.38
      group.rotation.x = t * 0.22
      group.position.y = Math.sin(t * 1.1) * 0.12
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      geo1.dispose()
      mat1.dispose()
      geo2.dispose()
      mat2.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className="flex justify-center mt-2 mb-6 md:mb-8">
      <div ref={containerRef} className="w-[210px] h-[190px] md:w-[250px] md:h-[220px]" aria-hidden="true" />
    </div>
  )
}
