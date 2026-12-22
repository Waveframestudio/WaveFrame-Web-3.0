import { useEffect, useRef } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

/**
 * Cinema-grade Hyperspace Light-Speed Warp field (pure Three.js, single draw call).
 * Auto-pauses via IntersectionObserver when scrolled out of view.
 */
export function WarpField() {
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
      45,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    )
    camera.position.z = 6.5

    const warpCount = isMobile ? 160 : 280
    const warpDepth = 28
    const warpVerts = new Float32Array(warpCount * 2 * 3)
    const warpColors = new Float32Array(warpCount * 2 * 3)
    const warpData: { x: number; y: number; offset: number; speed: number; baseLen: number }[] = []
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xd8f8ff),
      new THREE.Color(0x3dd6f5),
      new THREE.Color(0x6040ff),
      new THREE.Color(0x33ffb5),
    ]
    for (let i = 0; i < warpCount; i++) {
      const ang = Math.random() * Math.PI * 2
      const rad = 0.35 + Math.pow(Math.random(), 0.65) * 5.2
      const x = Math.cos(ang) * rad
      const y = Math.sin(ang) * rad
      warpData.push({
        x,
        y,
        offset: Math.random(),
        speed: 0.28 + Math.random() * 0.42,
        baseLen: 0.55 + Math.random() * 2.1,
      })
      const c = palette[i % palette.length]
      const tail = i * 6
      const head = tail + 3
      warpColors[tail] = c.r * 0.04
      warpColors[tail + 1] = c.g * 0.04
      warpColors[tail + 2] = c.b * 0.04
      warpColors[head] = c.r
      warpColors[head + 1] = c.g
      warpColors[head + 2] = c.b
    }

    const warpGeo = new THREE.BufferGeometry()
    warpGeo.setAttribute("position", new THREE.BufferAttribute(warpVerts, 3))
    warpGeo.setAttribute("color", new THREE.BufferAttribute(warpColors, 3))
    const warpLines = new THREE.LineSegments(
      warpGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    warpLines.position.y = 0.7
    scene.add(warpLines)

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
      (entries) => { visible = entries[0]?.isIntersecting ?? false },
      { threshold: 0.01 }
    )
    io.observe(container)

    let raf = 0
    let last = 0
    const start = performance.now()
    const wp = warpGeo.attributes.position as THREE.BufferAttribute
    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)
      if (!visible || document.hidden) return
      if (now - last < FRAME_MS) return
      last = now

      const t = (now - start) * 0.001
      for (let i = 0; i < warpCount; i++) {
        const s = warpData[i]
        const prog = (s.offset + t * s.speed) % 1
        const ease = prog * prog
        const zHead = -warpDepth + ease * (warpDepth + 7.0)
        const stretch = s.baseLen * (0.35 + ease * 2.8)
        const idx = i * 2
        wp.setXYZ(idx, s.x, s.y, zHead - stretch)
        wp.setXYZ(idx + 1, s.x, s.y, zHead)
      }
      wp.needsUpdate = true
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      warpGeo.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
}
