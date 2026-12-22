import { useEffect, useRef } from "react"
import * as THREE from "three"

const MAX_DPR = 1.25
const FRAME_MS = 1000 / 60

function createEnvMap(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x050a14)
  const panelGeo = new THREE.PlaneGeometry(1, 1)
  ;[
    { pos: [0, 6, 0], rot: [Math.PI / 2, 0, 0], scale: [14, 14, 1], color: 0x3dd6f5, intensity: 3.0 },
    { pos: [7, 2, 5], rot: [0, -Math.PI / 3, 0], scale: [6, 10, 1], color: 0xffffff, intensity: 3.2 },
    { pos: [-7, 1, 4], rot: [0, Math.PI / 3, 0], scale: [6, 10, 1], color: 0x6040ff, intensity: 3.0 },
  ].forEach(({ pos, rot, scale, color, intensity }) => {
    const m = new THREE.Mesh(
      panelGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    )
    m.position.set(pos[0], pos[1], pos[2])
    m.rotation.set(rot[0], rot[1], rot[2])
    m.scale.set(scale[0], scale[1], scale[2])
    envScene.add(m)
  })
  const envRT = pmrem.fromScene(envScene, 0.025)
  panelGeo.dispose()
  pmrem.dispose()
  return envRT
}

/**
 * Obsidian-sapphire chrome Saturn-like planet with concentric glowing rings & orbiting moon.
 * Mounted behind the Footer; auto-pauses via IntersectionObserver when off-screen.
 */
export function FooterPlanet() {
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
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const envRT = createEnvMap(renderer)
    scene.environment = envRT.texture

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 100)
    camera.position.z = isMobile ? 8.2 : 7.0

    const planetGroup = new THREE.Group()
    planetGroup.scale.setScalar(isMobile ? 0.85 : 1.05)
    planetGroup.rotation.set(0.32, 0, -0.42)
    scene.add(planetGroup)

    const sphereGeo = new THREE.SphereGeometry(1.42, 48, 48)
    const sphereMat = new THREE.MeshPhysicalMaterial({
      color: 0x18263d,
      metalness: 0.95,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.85,
    })
    const sphere = new THREE.Mesh(sphereGeo, sphereMat)
    // Subtle wireframe meridians so the axial spin is clearly visible
    sphere.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(1.44, 18, 12),
        new THREE.MeshBasicMaterial({ color: 0x3dd6f5, wireframe: true, transparent: true, opacity: 0.18 })
      )
    )
    planetGroup.add(sphere)

    const ringCanvas = document.createElement("canvas")
    ringCanvas.width = 512
    ringCanvas.height = 16
    const rctx = ringCanvas.getContext("2d")!
    const grad = rctx.createLinearGradient(0, 0, 512, 0)
    grad.addColorStop(0.0, "rgba(61, 214, 245, 0.0)")
    grad.addColorStop(0.1, "rgba(61, 214, 245, 0.55)")
    grad.addColorStop(0.22, "rgba(96, 64, 255, 0.35)")
    grad.addColorStop(0.28, "rgba(0, 0, 0, 0.0)")
    grad.addColorStop(0.36, "rgba(220, 248, 255, 0.65)")
    grad.addColorStop(0.55, "rgba(51, 255, 181, 0.3)")
    grad.addColorStop(0.7, "rgba(96, 64, 255, 0.45)")
    grad.addColorStop(1.0, "rgba(61, 214, 245, 0.0)")
    rctx.fillStyle = grad
    rctx.fillRect(0, 0, 512, 16)
    const ringTex = new THREE.CanvasTexture(ringCanvas)
    ringTex.colorSpace = THREE.SRGBColorSpace

    const ringGeo = new THREE.RingGeometry(1.85, 3.15, 96)
    const pos = ringGeo.attributes.position
    const uv = ringGeo.attributes.uv
    const v3 = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i)
      uv.setXY(i, (v3.length() - 1.85) / (3.15 - 1.85), 0.5)
    }
    const saturnRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ map: ringTex, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })
    )
    saturnRing.rotation.x = Math.PI / 2
    planetGroup.add(saturnRing)

    const moonGroup = new THREE.Group()
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xe8fbff, emissive: 0x3dd6f5, emissiveIntensity: 0.7 })
    )
    moon.position.set(3.4, 0, 0)
    moonGroup.add(moon)
    planetGroup.add(moonGroup)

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
      sphere.rotation.y = t * 0.65
      sphere.rotation.x = Math.sin(t * 0.45) * 0.1
      saturnRing.rotation.z = t * 0.45
      planetGroup.rotation.x = 0.34 + Math.sin(t * 0.45) * 0.1
      planetGroup.rotation.z = -0.42 + Math.cos(t * 0.35) * 0.08
      planetGroup.position.y = Math.sin(t * 0.8) * 0.14
      moonGroup.rotation.y = t * 0.55
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      envRT.dispose()
      sphereGeo.dispose()
      sphereMat.dispose()
      ringGeo.dispose()
      ringTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={containerRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
}
