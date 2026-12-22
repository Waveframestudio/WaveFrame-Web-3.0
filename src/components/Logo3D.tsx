import { useEffect, useRef } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

/**
 * Pure Three.js renderer for the real WaveFrame 3D logo (/3D models/logo3dmodel.glb).
 * Zero @react-three/fiber overhead, capped DPR (<= 1.25), auto-paused when off-screen.
 */
export function Logo3DCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.25
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    )
    camera.position.z = 5

    scene.add(new THREE.AmbientLight(0xffffff, 1.2))
    const p1 = new THREE.PointLight(0x3dd6f5, 25, 30)
    p1.position.set(10, 10, 10)
    scene.add(p1)
    const p2 = new THREE.PointLight(0x6040ff, 20, 30)
    p2.position.set(-10, -10, -10)
    scene.add(p2)
    const spot = new THREE.SpotLight(0xffffff, 22, 30, 0.5, 1)
    spot.position.set(0, 5, 4)
    scene.add(spot)

    const pivot = new THREE.Group()
    scene.add(pivot)

    const loader = new GLTFLoader()
    let disposed = false
    loader.load("/3D models/logo3dmodel.glb", (gltf) => {
      if (disposed) return
      const model = gltf.scene
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material
          if (mat && "metalness" in mat) {
            (mat as THREE.MeshStandardMaterial).metalness = 0.85
            ;(mat as THREE.MeshStandardMaterial).roughness = 0.15
          }
        }
      })

      // Center & normalize scale to fit nicely inside the container
      const box = new THREE.Box3().setFromObject(model)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z, 0.001)
      const scale = 2.6 / maxDim
      model.scale.setScalar(scale)
      model.position.sub(center.multiplyScalar(scale))
      pivot.add(model)
    })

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
      (entries) => { visible = entries[0]?.isIntersecting ?? true },
      { threshold: 0.01 }
    )
    io.observe(container)

    let raf = 0
    let last = 0
    const start = performance.now()
    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)
      if (!visible || document.hidden) return
      if (now - last < 16) return
      last = now
      const t = (now - start) * 0.001
      pivot.rotation.y = t * 0.8
      pivot.position.y = Math.sin(t * 1.6) * 0.12
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="w-full h-full" />
}
