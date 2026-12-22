import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/lib/LanguageContext"
import { WarpField } from "./WarpField"

gsap.registerPlugin(ScrollTrigger)

export function CTASection() {
  const { language } = useLanguage()
  const sectionRef = useRef<HTMLElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".cta-item",
        { opacity: 0, y: 50, rotateX: -30 },
        {
          opacity: 1, y: 0, rotateX: 0, duration: 1.2, stagger: 0.2, ease: "power4.out",
          scrollTrigger: { trigger: contentRef.current, start: "top 80%" },
        }
      )
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={sectionRef} id="cta" className="relative pt-28 md:pt-36 pb-32 overflow-hidden bg-[#060c14] scroll-mt-32">
      <div className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center opacity-70">
        <WarpField />
        <div className="w-[420px] h-[420px] md:w-[680px] md:h-[680px] rounded-full bg-[radial-gradient(circle,rgba(61,214,245,0.1)_0%,rgba(96,64,255,0.05)_40%,transparent_70%)]" />
      </div>

      <div ref={contentRef} className="relative z-10 max-w-5xl mx-auto px-6 text-center">
        <div className="cta-item opacity-0 inline-flex items-center gap-3 glass rounded-full px-5 py-2 border border-primary/20 mb-10">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
          <span className="text-xs font-black tracking-[0.3em] uppercase text-primary">
            {language === 'es' ? 'Contacto' : 'Contact'}
          </span>
        </div>

        <h2 className="cta-item opacity-0 text-5xl md:text-9xl font-black tracking-tighter uppercase italic mb-8 md:mb-10 leading-[0.95] md:leading-[0.85] text-white">
          {language === 'es' ? 'Tu proyecto' : 'Your project'} <br />
          <span className="text-gradient not-italic">{language === 'es' ? 'empieza aquí.' : 'starts here.'}</span>
        </h2>

        <p className="cta-item opacity-0 text-white/50 text-lg md:text-2xl leading-relaxed mb-10 md:mb-14 max-w-3xl mx-auto font-medium px-4">
          {language === 'es'
            ? '¿Listo para dominar tu industria con tecnología de vanguardia? Agenda una sesión estratégica de 30 minutos y hagamos realidad tu próxima gran innovación.'
            : 'Ready to dominate your industry with cutting-edge technology? Schedule a 30-minute strategic session and let\'s make your next great innovation a reality.'}
        </p>

        <div className="cta-item opacity-0 flex flex-col sm:flex-row items-center gap-4 md:gap-6 justify-center mb-16 md:mb-20 px-4">
          <a href="https://wa.me/5491163704522" target="_blank" rel="noopener noreferrer" className="cyber-button w-full max-w-xs sm:w-auto sm:max-w-none px-6 py-4 md:px-8 md:py-5 text-sm md:text-base flex items-center justify-center whitespace-nowrap md:w-64">
            {language === 'es' ? 'Hablar por WhatsApp' : 'Chat on WhatsApp'}
          </a>
          <a href="mailto:wave1frame@gmail.com" className="w-full max-w-xs sm:w-auto sm:max-w-none px-6 py-4 md:px-8 md:py-5 text-sm md:text-base rounded-xl font-black glass glass-hover text-white border border-white/10 transition-all hover:scale-105 flex items-center justify-center whitespace-nowrap md:w-64">
            {language === 'es' ? 'Enviar Email' : 'Send Email'}
          </a>
        </div>

      </div>
    </section>
  )
}
