import { useEffect, useRef } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

/**
 * WaveFrame Digital Wave Grid (double-layer cyan + indigo wireframe terrain).
 * Ultra-lightweight, single scene, transparent background so BurnIntro stars shine behind it.
 * Auto-pauses via IntersectionObserver when scrolled out of view.
 */
export function HeroScene() {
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
    camera.position.z = isMobile ? 7.8 : 6.8

    const root = new THREE.Group()
    root.scale.setScalar(isMobile ? 0.82 : 1.05)
    scene.add(root)

    // Double-layer digital wave wireframe grid (wide enough so side edges never show)
    const waveGeo = new THREE.PlaneGeometry(24, 12, isMobile ? 42 : 68, isMobile ? 24 : 36)
    const wavePos = waveGeo.attributes.position as THREE.BufferAttribute
    const waveBaseZ = new Float32Array(wavePos.count)

    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x3dd6f5,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    })
    const waveMesh = new THREE.Mesh(waveGeo, waveMat)
    waveMesh.rotation.x = -Math.PI / 2.65
    waveMesh.position.y = -1.1
    root.add(waveMesh)

    const waveMat2 = new THREE.MeshBasicMaterial({
      color: 0x6040ff,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    })
    const waveMesh2 = new THREE.Mesh(waveGeo, waveMat2)
    waveMesh2.rotation.x = -Math.PI / 2.65
    waveMesh2.position.y = -1.38
    root.add(waveMesh2)

    // Mouse parallax
    let targetX = 0
    let targetY = 0
    const onPointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 0.45
      targetY = (e.clientY / window.innerHeight - 0.5) * 0.3
    }
    if (!isMobile) window.addEventListener("pointermove", onPointerMove, { passive: true })

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth
      const h = Math.max(container.clientHeight, 1)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(container)

    let visible = true
    const io = new IntersectionObserver(
      (en) => { visible = en[0]?.isIntersecting ?? true },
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
      root.rotation.y += (targetX - root.rotation.y) * 0.045
      root.rotation.x += (targetY - root.rotation.x) * 0.045

      for (let i = 0; i < wavePos.count; i++) {
        const x = wavePos.getX(i)
        const y = wavePos.getY(i)
        wavePos.setZ(
          i,
          waveBaseZ[i] + Math.sin(x * 0.9 + t * 1.4) * 0.35 + Math.cos(y * 1.1 + t * 1.1) * 0.28
        )
      }
      wavePos.needsUpdate = true

      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener("pointermove", onPointerMove)
      waveGeo.dispose()
      waveMat.dispose()
      waveMat2.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="w-full h-full" aria-hidden="true" />
}
