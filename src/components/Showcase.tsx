import { useEffect, useRef } from "react"
import * as THREE from "three"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/lib/LanguageContext"

gsap.registerPlugin(ScrollTrigger)

function ShowcaseCubeCanvas() {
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
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    )
    camera.position.z = 4

    scene.add(new THREE.AmbientLight(0xffffff, 0.35))
    const p1 = new THREE.PointLight(0x3dd6f5, 18, 20)
    p1.position.set(3, 3, 3)
    scene.add(p1)
    const p2 = new THREE.PointLight(0x6040ff, 14, 20)
    p2.position.set(-3, -3, 2)
    scene.add(p2)

    const group = new THREE.Group()
    scene.add(group)

    const boxGeo = new THREE.BoxGeometry(1, 1, 1)
    const cubeSpecs = [
      { color: 0x3dd6f5, emissive: 0x0a9db8, wireframe: false, opacity: 0.7 },
      { color: 0x6040ff, emissive: 0x3020aa, wireframe: true, opacity: 0.45 },
      { color: 0x00e8d0, emissive: 0x009970, wireframe: true, opacity: 0.45 },
    ]
    const materials: THREE.Material[] = []
    cubeSpecs.forEach((spec, i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.emissive,
        emissiveIntensity: 0.45,
        metalness: 0.9,
        roughness: 0.1,
        wireframe: spec.wireframe,
        transparent: true,
        opacity: spec.opacity,
      })
      materials.push(mat)
      const mesh = new THREE.Mesh(boxGeo, mat)
      mesh.rotation.set((i * Math.PI) / 3, (i * Math.PI) / 4, 0)
      mesh.scale.setScalar(1.4 - i * 0.25)
      group.add(mesh)
    })

    const sphereGeo = new THREE.SphereGeometry(0.06, 12, 12)
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0x3dd6f5 })
    materials.push(sphereMat)
    const corners: [number, number, number][] = [
      [0.8, 0.8, 0.8], [-0.8, 0.8, 0.8], [0.8, -0.8, 0.8], [-0.8, -0.8, 0.8],
      [0.8, 0.8, -0.8], [-0.8, 0.8, -0.8], [0.8, -0.8, -0.8], [-0.8, -0.8, -0.8],
    ]
    corners.forEach(([x, y, z]) => {
      const dot = new THREE.Mesh(sphereGeo, sphereMat)
      dot.position.set(x, y, z)
      group.add(dot)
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
      group.rotation.y = t * 0.35
      group.rotation.x = Math.sin(t * 0.25) * 0.25 + 0.3
      group.position.y = Math.sin(t * 1.1) * 0.1
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      renderer.dispose()
      boxGeo.dispose()
      sphereGeo.dispose()
      materials.forEach((m) => m.dispose())
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="w-full h-full absolute inset-0" />
}

export function Showcase() {
  const { language } = useLanguage()
  const sectionRef = useRef<HTMLElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const visualRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(textRef.current, { opacity: 0, x: -60 }, {
        opacity: 1, x: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: textRef.current, start: "top 75%" },
      })
      gsap.fromTo(visualRef.current, { opacity: 0, x: 60 }, {
        opacity: 1, x: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: visualRef.current, start: "top 75%" },
      })
      gsap.fromTo(".showcase-stat", { opacity: 0, y: 30 }, {
        opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.12,
        scrollTrigger: { trigger: ".showcase-stats", start: "top 80%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  const webgl = typeof window !== "undefined" && (() => {
    const c = document.createElement("canvas")
    return c.getContext("webgl") || c.getContext("experimental-webgl")
  })()

  return (
    <section ref={sectionRef} id="showcase" className="relative pt-10 pb-32 overflow-hidden scroll-mt-32">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-card/20 via-card/40 to-card/20" />
      <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[600px] h-[600px] bg-chart-2/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative max-w-4xl mx-auto px-6">
        <div ref={textRef} className="space-y-8 opacity-0">
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 border border-border/40">
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              {language === 'es' ? 'Sistemas & Automatización' : 'Systems & Automation'}
            </span>
          </div>
          <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic leading-[0.92]">
            <span className="text-foreground block">{language === 'es' ? 'Sistemas de Alta Eficiencia' : 'High-Efficiency Systems'}</span>
            <span className="text-gradient block not-italic">{language === 'es' ? 'Personales e Industriales.' : 'Personal & Industrial.'}</span>
          </h2>
          <p className="text-muted-foreground leading-relaxed text-lg">
            {language === 'es' 
              ? 'Diseñamos e implementamos arquitecturas de software avanzadas enfocadas en optimizar operaciones, eliminar cuellos de botella y multiplicar la productividad tanto en PyMEs como en grandes empresas.' 
              : 'We design and implement advanced software architectures focused on optimizing operations, eliminating bottlenecks, and multiplying productivity across SMEs and enterprise companies.'}
          </p>
          <div className="space-y-4">
            {[
              { 
                title: language === 'es' ? "Automatización de Procesos Críticos" : "Critical Process Automation", 
                desc: language === 'es' ? "Flujos de trabajo inteligentes que reducen tiempos operativos y eliminan errores humanos." : "Intelligent workflows that reduce operational time and eliminate human errors." 
              },
              { 
                title: language === 'es' ? "Sistemas Industriales & ERP/CRM A Medida" : "Industrial Systems & Custom ERP/CRM", 
                desc: language === 'es' ? "Plataformas robustas conectadas en tiempo real para control total de planta y negocio." : "Robust real-time connected platforms for total plant and business control." 
              },
              { 
                title: language === 'es' ? "Eficiencia Personal & Empresarial" : "Personal & Enterprise Efficiency", 
                desc: language === 'es' ? "Herramientas hechas a la medida exacta de las necesidades de tu equipo para escalar." : "Tools custom-built to match your team's exact needs to scale effortlessly." 
              },
            ].map((item, i) => (
              <div key={i} className="flex gap-4 p-4 rounded-xl border border-border/30 hover:border-primary/30 transition-colors duration-300 group">
                <div className="w-5 h-5 rounded-full border border-primary/50 flex items-center justify-center shrink-0 mt-0.5 group-hover:border-primary transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground mb-0.5">{item.title}</div>
                  <div className="text-xs text-muted-foreground" dangerouslySetInnerHTML={{ __html: item.desc }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function ShowcaseCubeSection() {
  const { language } = useLanguage()
  const sectionRef = useRef<HTMLElement>(null)
  const visualRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(visualRef.current, { opacity: 0, y: 40 }, {
        opacity: 1, y: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: visualRef.current, start: "top 80%" },
      })
      gsap.fromTo(".showcase-stat", { opacity: 0, y: 30 }, {
        opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.12,
        scrollTrigger: { trigger: ".showcase-stats", start: "top 85%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={sectionRef} id="waveframe-core" className="relative py-16 md:py-24 overflow-hidden">
      <div className="relative max-w-md mx-auto px-6">
        <div ref={visualRef} className="opacity-0 space-y-8">
          <div className="relative aspect-square w-full max-w-md mx-auto">
            <div className="absolute inset-0 bg-primary/5 rounded-3xl blur-2xl animate-pulse-glow" />
            <div className="relative w-full h-full min-h-[360px] rounded-3xl overflow-hidden glass-card flex items-center justify-center">
              <ShowcaseCubeCanvas />
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-4 left-4 text-xs font-mono text-primary/60">
                  <div>WAVEFRAME_CORE v3.14.1</div>
                  <div className="mt-0.5 text-primary/40">{language === 'es' ? 'ESTADO: EN LÍNEA' : 'STATUS: ONLINE'}</div>
                </div>
                <div className="absolute top-3.5 right-4 flex items-center gap-2">
                  <svg width="64" height="24" viewBox="0 0 80 24" fill="none" className="overflow-visible">
                    <path
                      d="M0 12 H18 L24 4 L30 20 L36 12 H46 L50 8 L54 16 L58 12 H80"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-primary/20"
                    />
                    <path
                      d="M0 12 H18 L24 4 L30 20 L36 12 H46 L50 8 L54 16 L58 12 H80"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="180"
                      className="text-primary drop-shadow-[0_0_6px_rgba(61,214,245,0.8)] animate-[ecg_2.2s_linear_infinite]"
                    />
                  </svg>
                </div>
                <div className="absolute bottom-4 left-4 right-4 h-px bg-gradient-to-r from-primary/30 via-primary/60 to-primary/30" />
              </div>
            </div>
          </div>

          <div className="showcase-stats grid grid-cols-3 gap-2.5 sm:gap-4">
            {[
              { value: "+300%", label: language === 'es' ? "Eficiencia operativa" : "Operational Efficiency" },
              { value: "100%", label: language === 'es' ? "Adaptado a tu negocio" : "Tailored to Your Business" },
              { value: "99%", label: language === 'es' ? "Disponibilidad continua" : "Continuous Availability" },
            ].map((stat, i) => (
              <div key={i} className="showcase-stat opacity-0 glass-card rounded-xl px-2 py-3.5 sm:p-4 text-center overflow-hidden">
                <div className="text-xl sm:text-2xl font-black text-gradient-static whitespace-nowrap">{stat.value}</div>
                <div className="text-[11px] sm:text-xs text-muted-foreground mt-1 leading-tight">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
