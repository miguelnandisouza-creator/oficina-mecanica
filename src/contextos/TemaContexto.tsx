// Tema claro/escuro: coloca ou tira a classe "dark" da tag <html>
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Tema = 'claro' | 'escuro'
const CHAVE = 'oficina.tema'

const TemaContexto = createContext<{ tema: Tema; alternar: () => void } | null>(null)

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(() => {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo === 'claro' || salvo === 'escuro') return salvo
    // Sem preferência salva: segue o sistema operacional
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
    localStorage.setItem(CHAVE, tema)
  }, [tema])

  const alternar = () => setTema((t) => (t === 'escuro' ? 'claro' : 'escuro'))
  return <TemaContexto.Provider value={{ tema, alternar }}>{children}</TemaContexto.Provider>
}

export function useTema() {
  const ctx = useContext(TemaContexto)
  if (!ctx) throw new Error('useTema precisa estar dentro de <TemaProvider>')
  return ctx
}
