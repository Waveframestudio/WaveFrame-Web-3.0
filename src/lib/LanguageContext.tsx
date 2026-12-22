import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

export type Language = "es" | "en"

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const translations: Record<Language, Record<string, string>> = {
  es: {
    "nav.services": "Servicios",
    "nav.about": "Nosotros",
    "nav.projects": "Proyectos",
    "nav.contact": "Contacto",
    "nav.start": "Empezar",
    "hero.badge": "Empresa de Desarrollo de Software",
    "hero.desc": "Fusionamos diseño de vanguardia con ingeniería de alto impacto para convertir visiones ambiciosas en realidades digitales imbatibles.",
    "hero.cta.connect": "Conectemos",
    "hero.cta.how": "Cómo trabajamos",
    "hero.side": "Interfaz de Sistema Avanzada // WaveFrame",
    "hero.scroll": "Desliza para Explorar",
  },
  en: {
    "nav.services": "Services",
    "nav.about": "About Us",
    "nav.projects": "Projects",
    "nav.contact": "Contact",
    "nav.start": "Start",
    "hero.badge": "Software Development Company",
    "hero.desc": "We fuse avant-garde design with high-impact engineering to turn ambitious visions into unbeatable digital realities.",
    "hero.cta.connect": "Let's Connect",
    "hero.cta.how": "How we work",
    "hero.side": "Advanced System Interface // WaveFrame",
    "hero.scroll": "Scroll to Explore",
  }
}

const LANG_KEY = "wf-lang"
const LANG_EVENT = "wf-lang-change"

function getStoredLang(): Language {
  if (typeof window === "undefined") return "es"
  const stored = window.localStorage.getItem(LANG_KEY)
  return stored === "en" ? "en" : "es"
}

export function setGlobalLanguage(lang: Language) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(LANG_KEY, lang)
  window.dispatchEvent(new CustomEvent<Language>(LANG_EVENT, { detail: lang }))
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLangState] = useState<Language>("es")

  useEffect(() => {
    setLangState(getStoredLang())
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<Language>).detail
      if (next === "es" || next === "en") setLangState(next)
    }
    window.addEventListener(LANG_EVENT, onChange)
    return () => window.removeEventListener(LANG_EVENT, onChange)
  }, [])

  const setLanguage = (lang: Language) => {
    setLangState(lang)
    setGlobalLanguage(lang)
  }

  const t = (key: string) => translations[language][key] || key

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

/**
 * Works both inside a LanguageProvider and inside standalone Astro React islands,
 * syncing language across all islands via localStorage + CustomEvent.
 */
export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext)
  const [language, setLangState] = useState<Language>("es")

  useEffect(() => {
    if (context) return
    setLangState(getStoredLang())
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<Language>).detail
      if (next === "es" || next === "en") setLangState(next)
    }
    window.addEventListener(LANG_EVENT, onChange)
    return () => window.removeEventListener(LANG_EVENT, onChange)
  }, [context])

  if (context) return context

  const setLanguage = (lang: Language) => {
    setLangState(lang)
    setGlobalLanguage(lang)
  }

  const t = (key: string) => translations[language][key] || key
  return { language, setLanguage, t }
}
