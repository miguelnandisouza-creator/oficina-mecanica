// =====================================================================
// RÁDIO DA OFICINA
// O tocador de áudio fica AQUI, acima de todas as páginas. Como este
// componente nunca é desmontado ao trocar de rota, a música não para.
// =====================================================================
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContexto'

export interface Musica { nome: string; url: string }

interface ValorRadio {
  lista: Musica[]
  indice: number
  tocando: boolean
  tempo: number
  duracao: number
  volume: number
  adicionarArquivos: (arquivos: FileList | File[]) => void
  tocarIndice: (i: number) => void
  alternarPlay: () => void
  pausar: () => void
  anterior: () => void
  proxima: () => void
  buscar: (segundos: number) => void
  mudarVolume: (v: number) => void
  remover: (i: number) => void
  limpar: () => void
}

const RadioContexto = createContext<ValorRadio | null>(null)

export function RadioProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  // Um único elemento <audio> para o sistema inteiro
  const [elementoAudio] = useState(() => new Audio()) // criado só uma vez
  const audio = useRef<HTMLAudioElement>(elementoAudio)
  const [lista, setLista] = useState<Musica[]>([])
  const [indice, setIndice] = useState(-1)
  const [tocando, setTocando] = useState(false)
  const [tempo, setTempo] = useState(0)
  const [duracao, setDuracao] = useState(0)
  const [volume, setVolume] = useState(() => Number(localStorage.getItem('oficina.volume') ?? 0.7))

  // Referência à lista atual, para usar dentro dos eventos do <audio>
  const estado = useRef({ lista, indice })
  estado.current = { lista, indice }

  const tocarIndice = useCallback((i: number) => {
    const musica = estado.current.lista[i]
    if (!musica) return
    const a = audio.current
    a.src = musica.url
    a.play().catch(() => setTocando(false))
    setIndice(i)
  }, [])

  // Liga os "ouvintes" de eventos do áudio uma única vez
  useEffect(() => {
    const a = audio.current
    const aoTocar = () => setTocando(true)
    const aoPausar = () => setTocando(false)
    const aoTempo = () => setTempo(a.currentTime)
    const aoCarregar = () => setDuracao(a.duration || 0)
    // Quando a música acaba, vai para a próxima (volta ao início no fim da lista)
    const aoTerminar = () => {
      const { lista: l, indice: i } = estado.current
      if (l.length) tocarIndice((i + 1) % l.length)
    }
    a.addEventListener('play', aoTocar)
    a.addEventListener('pause', aoPausar)
    a.addEventListener('timeupdate', aoTempo)
    a.addEventListener('loadedmetadata', aoCarregar)
    a.addEventListener('ended', aoTerminar)
    return () => {
      a.removeEventListener('play', aoTocar)
      a.removeEventListener('pause', aoPausar)
      a.removeEventListener('timeupdate', aoTempo)
      a.removeEventListener('loadedmetadata', aoCarregar)
      a.removeEventListener('ended', aoTerminar)
    }
  }, [tocarIndice])

  useEffect(() => {
    audio.current.volume = volume
    localStorage.setItem('oficina.volume', String(volume))
  }, [volume])

  // Ao sair do sistema, a música para
  useEffect(() => { if (!usuario) audio.current.pause() }, [usuario])

  function adicionarArquivos(arquivos: FileList | File[]) {
    const novas = Array.from(arquivos)
      .filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name))
      .map((f) => ({ nome: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }))
    if (!novas.length) return
    const eraVazia = estado.current.lista.length === 0
    const nova = [...estado.current.lista, ...novas]
    estado.current.lista = nova
    setLista(nova)
    if (eraVazia) tocarIndice(0) // começa a tocar sozinho na primeira vez
  }

  function alternarPlay() {
    const a = audio.current
    if (indice < 0) { tocarIndice(0); return }
    if (a.paused) a.play().catch(() => {})
    else a.pause()
  }

  function anterior() {
    if (!lista.length) return
    // Se já tocou mais de 3 s, volta ao começo da mesma música
    if (audio.current.currentTime > 3) { audio.current.currentTime = 0; return }
    tocarIndice((indice - 1 + lista.length) % lista.length)
  }

  function proxima() {
    if (lista.length) tocarIndice((indice + 1) % lista.length)
  }

  function remover(i: number) {
    URL.revokeObjectURL(lista[i].url)
    const nova = lista.filter((_, j) => j !== i)
    estado.current.lista = nova
    setLista(nova)
    if (i === indice) {
      audio.current.pause()
      if (nova.length) tocarIndice(Math.min(i, nova.length - 1))
      else { audio.current.removeAttribute('src'); setIndice(-1); setTempo(0); setDuracao(0) }
    } else if (i < indice) {
      setIndice(indice - 1)
    }
  }

  function limpar() {
    audio.current.pause()
    audio.current.removeAttribute('src')
    lista.forEach((m) => URL.revokeObjectURL(m.url))
    estado.current.lista = []
    setLista([])
    setIndice(-1)
    setTempo(0)
    setDuracao(0)
  }

  return (
    <RadioContexto.Provider value={{
      lista, indice, tocando, tempo, duracao, volume, adicionarArquivos, tocarIndice, alternarPlay,
      anterior, proxima, pausar: () => audio.current.pause(), buscar: (s) => { audio.current.currentTime = s }, mudarVolume: setVolume, remover, limpar,
    }}>
      {children}
    </RadioContexto.Provider>
  )
}

export function useRadio() {
  const ctx = useContext(RadioContexto)
  if (!ctx) throw new Error('useRadio precisa estar dentro de <RadioProvider>')
  return ctx
}
