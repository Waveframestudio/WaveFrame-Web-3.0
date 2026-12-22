import { useEffect, useRef, useState } from "react"
import { BurnConfirm } from "./BurnConfirm"

function ExplodingWaveLogo({ ignite }: { ignite: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ignitedRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const VW = window.innerWidth
    const VH = window.innerHeight
    canvas.width = Math.round(VW * dpr)
    canvas.height = Math.round(VH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // Render the logo onto a small offscreen canvas first to sample its exact pixels
    const LW = 280
    const LH = 180
    const off = document.createElement("canvas")
    off.width = LW
    off.height = LH
    const octx = off.getContext("2d")!
    const grad = octx.createLinearGradient(24, 20, 256, 150)
    grad.addColorStop(0, "#00ff88")
    grad.addColorStop(0.5, "#00ffff")
    grad.addColorStop(1, "#ff00ff")
    octx.lineCap = "round"
    octx.strokeStyle = grad

    octx.lineWidth = 18
    octx.globalAlpha = 1
    octx.beginPath()
    octx.moveTo(28, 128)
    octx.bezierCurveTo(72, 92, 108, 74, 140, 74)
    octx.bezierCurveTo(172, 74, 208, 92, 252, 128)
    octx.stroke()

    octx.lineWidth = 10
    octx.globalAlpha = 0.72
    octx.beginPath()
    octx.moveTo(28, 86)
    octx.bezierCurveTo(72, 50, 108, 32, 140, 32)
    octx.bezierCurveTo(172, 32, 208, 50, 252, 86)
    octx.stroke()
    octx.globalAlpha = 1

    const logoScale = VW < 768 ? 0.68 : 0.82
    const drawW = LW * logoScale
    const drawH = LH * logoScale
    const ox = (VW - drawW) / 2
    const oy = (VH - drawH) / 2

    ctx.clearRect(0, 0, VW, VH)
    ctx.drawImage(off, ox, oy, drawW, drawH)

    // Sample logo pixels into free-flying full-screen explosion particles
    const img = octx.getImageData(0, 0, LW, LH).data
    type P = { x: number; y: number; vx: number; vy: number; r: number; g: number; b: number; size: number; life: number; decay: number }
    const particles: P[] = []
    const step = 4
    const cx = VW / 2
    const cy = VH / 2
    for (let y = 0; y < LH; y += step) {
      for (let x = 0; x < LW; x += step) {
        const i = (y * LW + x) * 4
        if (img[i + 3] > 80) {
          const px = ox + x * logoScale
          const py = oy + y * logoScale
          const dx = px - cx
          const dy = py - cy
          const dist = Math.hypot(dx, dy) || 1
          const speed = 3.5 + Math.random() * 10.5
          particles.push({
            x: px,
            y: py,
            vx: (dx / dist) * speed + (Math.random() - 0.5) * 3.0,
            vy: (dy / dist) * speed + (Math.random() - 0.5) * 3.0 - 0.6,
            r: img[i],
            g: img[i + 1],
            b: img[i + 2],
            size: 1.6 + Math.random() * 2.6,
            life: 1,
            decay: 0.014 + Math.random() * 0.02,
          })
        }
      }
    }

    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!ignitedRef.current) return

      ctx.clearRect(0, 0, VW, VH)
      let alive = 0
      for (const p of particles) {
        if (p.life <= 0) continue
        alive++
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.965
        p.vy *= 0.965
        p.life -= p.decay
        if (p.life > 0) {
          ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${p.life})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * p.life), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (alive === 0) cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (ignite) ignitedRef.current = true
  }, [ignite])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none drop-shadow-[0_0_22px_rgba(0,255,136,0.5)]"
      aria-hidden="true"
    />
  )
}

/**
 * Cinematic WaveFrame fire-burn intro:
 * 1. Official WaveFrame logo on dark midnight #060c14
 * 2. Logo literally shatters into glowing particles right as the cyan/violet WebGL fire explodes
 * 3. Drops behind content (z-0) so the real starry sky stays alive forever
 */
export function BurnIntro() {
  const [ignited, setIgnited] = useState(false)
  const [behind, setBehind] = useState(false)

  useEffect(() => {
    const tIgnite = window.setTimeout(() => setIgnited(true), 350)
    const tBehind = window.setTimeout(() => setBehind(true), 1100)
    return () => {
      window.clearTimeout(tIgnite)
      window.clearTimeout(tBehind)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none ${behind ? "z-0" : "z-[100]"}`}
    >
      <BurnConfirm
        burned={ignited}
        demo={false}
        holdMs={0}
        burnMs={2600}
        restoreMs={0}
        background="#060c14"
        afterBackground="transparent"
        colors={["#0b2e4d", "#3dd6f5", "#6040ff", "#e8fbff"]}
        glow="#3dd6f5"
        label=""
        after={<div />}
        style={{ minHeight: "100vh", background: "transparent" }}
      >
        <ExplodingWaveLogo ignite={ignited} />
      </BurnConfirm>
    </div>
  )
}

export default BurnIntro
