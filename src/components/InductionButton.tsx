import { useEffect, useRef } from "react"

interface InductionButtonProps {
  children: React.ReactNode
  onClick?: () => void
  className?: string
}

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"
const FS = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_arcs;
uniform float u_flash;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
             mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);
}
float fbm(vec2 p){
  float v=0.0; float a=0.5;
  for(int i=0;i<4;i++){ v+=a*noise(p); p=p*2.05+vec2(9.7,3.1); a*=0.5; }
  return v;
}
float sdRBox(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float ar = u_res.x / u_res.y;
  vec2 hs = vec2(ar * 0.5 - 0.14, 0.5 - 0.14);
  float d = sdRBox(p, hs, 0.16);
  float t = u_time;
  float hover = clamp(u_arcs / 6.0, 0.0, 1.0);
  vec3 col = vec3(0.024, 0.047, 0.078);
  float plate = 1.0 - smoothstep(-0.004, 0.004, d);
  vec3 plateCol = vec3(0.035, 0.055, 0.085);
  plateCol += vec3(0.014, 0.022, 0.035) * fbm(p * 9.0);
  plateCol += vec3(0.0, 0.25, 0.3) * exp(d * 9.0) * (0.28 + hover * 0.6);
  col = mix(col, plateCol, plate);
  col *= 1.0 + 0.5 * exp(-max(d, 0.0) * 16.0) * (1.0 - plate);
  float a = atan(p.y, p.x);
  vec3 arcCol = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float w = clamp(u_arcs - fi, 0.0, 1.0);
    float n1 = fbm(vec2(a * 2.4 + fi * 11.3, t * (1.6 + fi * 0.27) + fi * 53.1));
    float off = (n1 - 0.5) * (0.11 + u_flash * 0.1);
    float seg = smoothstep(0.35, 0.75, noise(vec2(a * 1.8 + fi * 7.7, t * (0.9 + fi * 0.13) + fi * 19.0)));
    seg = 0.3 + 0.7 * seg;
    float g = 0.0042 / (abs(d + off) + 0.006);
    arcCol += (vec3(0.0, 0.75, 0.9) * g + vec3(0.6, 1.0, 0.95) * g * g * 0.55) * w * seg;
  }
  float outerMask = 1.0 - smoothstep(0.04, 0.15, d);
  col += arcCol * (0.65 + 0.35 * hover) * outerMask;
  float ring = 0.006 / (abs(d) + 0.006);
  col += vec3(0.8, 0.98, 1.0) * ring * u_flash * 1.5 * outerMask;
  col += vec3(0.7, 0.95, 1.0) * u_flash * 0.16 * outerMask;
  gl_FragColor = vec4(col, 1.0);
}
`

export function InductionButton({ children, onClick, className = "" }: InductionButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const btn = btnRef.current
    const canvas = canvasRef.current
    if (!btn || !canvas) return

    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "high-performance" })
    if (!gl) return

    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS))
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const locP = gl.getAttribLocation(prog, "p")
    gl.enableVertexAttribArray(locP)
    gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, "u_res")
    const uTime = gl.getUniformLocation(prog, "u_time")
    const uArcs = gl.getUniformLocation(prog, "u_arcs")
    const uFlash = gl.getUniformLocation(prog, "u_flash")

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let arcs = 2.6
    let arcsTarget = 2.6
    let flash = 0
    let crawl = 0
    let last = performance.now()
    let raf = 0
    let visible = true

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
    })
    io.observe(btn)

    const onEnter = () => { arcsTarget = 5.8 }
    const onLeave = () => { arcsTarget = 2.6 }
    const onClickGlow = () => { flash = 1 }
    btn.addEventListener("mouseenter", onEnter)
    btn.addEventListener("mouseleave", onLeave)
    btn.addEventListener("focus", onEnter)
    btn.addEventListener("blur", onLeave)
    btn.addEventListener("click", onClickGlow)

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!visible || document.hidden) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      arcs += (arcsTarget - arcs) * Math.min(1, dt * 5)
      flash *= Math.exp(-3.6 * dt)
      crawl += dt * (0.6 + (arcs / 6) * 1.1 + flash * 2.0)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, reduced ? 3.0 : crawl)
      gl.uniform1f(uArcs, arcs)
      gl.uniform1f(uFlash, flash)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      btn.removeEventListener("mouseenter", onEnter)
      btn.removeEventListener("mouseleave", onLeave)
      btn.removeEventListener("focus", onEnter)
      btn.removeEventListener("blur", onLeave)
      btn.removeEventListener("click", onClickGlow)
    }
  }, [])

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={onClick}
      className={`relative inline-flex items-center justify-center bg-transparent cursor-pointer rounded-[14px] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${className}`}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full block rounded-[14px]" />
      <span
        className="relative z-10 pointer-events-none inline-flex items-center gap-2 font-bold tracking-[0.18em] uppercase text-[#e0f7f8]"
        style={{ textShadow: "0 0 12px rgba(0, 210, 255, .65), 0 1px 4px rgba(0, 0, 0, .8)" }}
      >
        {children}
      </span>
    </button>
  )
}
