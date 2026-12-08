// =====================================================================
// SPOTIFY DA OFICINA
// Transforma o sistema num "aparelho" do Spotify (como uma caixa de som):
// ele aparece na lista de dispositivos do app do Spotify no celular.
// Fica acima de todas as páginas, então a música não para ao trocar de tela.
// Exige conta Spotify PREMIUM.
// =====================================================================
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContexto'
import {
  apiSpotify, conectarSpotify, desconectarSpotify, erroDoLoginSpotify, obterTokenSpotify,
  spotifyConectado, spotifyConfigurado,
} from '../utils/spotify'

// ---- Tipos mínimos do "Web Playback SDK" (o tocador oficial do Spotify) ----
interface EstadoSdk {
  paused: boolean
  position: number
  duration: number
  track_window: { current_track: { name: string; uri: string; artists: { name: string }[]; album: { images: { url: string }[] } } }
}
interface PlayerSdk {
  connect(): Promise<boolean>
  disconnect(): void
  addListener(evento: string, f: (dados: never) => void): void
  togglePlay(): Promise<void>
  pause(): Promise<void>
  previousTrack(): Promise<void>
  nextTrack(): Promise<void>
  seek(ms: number): Promise<void>
  setVolume(v: number): Promise<void>
  activateElement(): Promise<void>
}
declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void
    Spotify?: { Player: new (opcoes: { name: string; getOAuthToken: (cb: (t: string) => void) => void; volume: number }) => PlayerSdk }
  }
}

export interface ItemSpotify { uri: string; nome: string; detalhe: string; capa?: string; tipo: 'playlist' | 'musica' | 'album' }

interface ValorSpotify {
  configurado: boolean
  conectado: boolean
  pronto: boolean // o aparelho já está ligado e aparece no Spotify
  erro: string
  faixa: { nome: string; artistas: string; capa?: string } | null
  tocando: boolean
  posicao: number // em segundos
  duracao: number
  volume: number
  conectar: () => void
  desconectar: () => void
  alternarPlay: () => void
  pausar: () => void
  anterior: () => void
  proxima: () => void
  buscar: (segundos: number) => void
  mudarVolume: (v: number) => void
  tocar: (item: ItemSpotify) => Promise<void>
  trazerParaCa: () => Promise<void>
  minhasPlaylists: () => Promise<ItemSpotify[]>
  pesquisar: (texto: string) => Promise<ItemSpotify[]>
  limparErro: () => void
}

const SpotifyContexto = createContext<ValorSpotify | null>(null)

/** Carrega o script oficial do Spotify uma vez só */
let carregandoSdk: Promise<void> | null = null
function carregarSdk() {
  if (!carregandoSdk) {
    carregandoSdk = new Promise((resolve) => {
      if (window.Spotify) { resolve(); return }
      window.onSpotifyWebPlaybackSDKReady = () => resolve()
      const s = document.createElement('script')
      s.src = 'https://sdk.scdn.co/spotify-player.js'
      s.async = true
      document.body.appendChild(s)
    })
  }
  return carregandoSdk
}

export function SpotifyProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  const [conectado, setConectado] = useState(spotifyConectado)
  const [aparelho, setAparelho] = useState('') // id do "aparelho" no Spotify
  const [erro, setErro] = useState(() => erroDoLoginSpotify() ?? '')
  const [faixa, setFaixa] = useState<ValorSpotify['faixa']>(null)
  const [tocando, setTocando] = useState(false)
  const [posicao, setPosicao] = useState(0)
  const [duracao, setDuracao] = useState(0)
  const [volume, setVolume] = useState(() => Number(localStorage.getItem('oficina.spotify.volume') ?? 0.6))
  const player = useRef<PlayerSdk | null>(null)
  const refVolume = useRef(volume)
  refVolume.current = volume

  const desconectar = useCallback(() => {
    player.current?.disconnect()
    player.current = null
    desconectarSpotify()
    setConectado(false)
    setAparelho('')
    setFaixa(null)
    setTocando(false)
  }, [])

  // Liga o tocador quando há login no sistema E no Spotify
  useEffect(() => {
    if (!usuario || !conectado || player.current) return
    let cancelado = false
    carregarSdk().then(() => {
      if (cancelado || !window.Spotify) return
      const p = new window.Spotify.Player({
        name: 'Oficina — Sistema',
        volume: refVolume.current,
        getOAuthToken: (cb) => {
          obterTokenSpotify().then(cb).catch(() => { setErro('O login do Spotify expirou. Conecte de novo.'); desconectar() })
        },
      })
      p.addListener('ready', ({ device_id }: { device_id: string }) => setAparelho(device_id))
      p.addListener('not_ready', () => setAparelho(''))
      p.addListener('player_state_changed', (estado: EstadoSdk | null) => {
        if (!estado) { setFaixa(null); setTocando(false); return }
        const t = estado.track_window.current_track
        setFaixa({ nome: t.name, artistas: t.artists.map((a) => a.name).join(', '), capa: t.album.images[0]?.url })
        setTocando(!estado.paused)
        setPosicao(estado.position / 1000)
        setDuracao(estado.duration / 1000)
      })
      p.addListener('account_error', () => setErro('O Spotify exige conta Premium para tocar no sistema.'))
      p.addListener('authentication_error', () => { setErro('O login do Spotify expirou. Conecte de novo.'); desconectar() })
      p.addListener('initialization_error', ({ message }: { message: string }) => setErro(`Este navegador não consegue tocar o Spotify: ${message}`))
      p.addListener('playback_error', ({ message }: { message: string }) => setErro(`Erro ao tocar: ${message}`))
      p.connect()
      player.current = p
    })
    return () => { cancelado = true }
  }, [usuario, conectado, desconectar])

  // Ao sair do sistema, a música para
  useEffect(() => { if (!usuario) player.current?.pause().catch(() => {}) }, [usuario])

  // Avança a barra de progresso enquanto toca
  useEffect(() => {
    if (!tocando) return
    const t = setInterval(() => setPosicao((p) => p + 1), 1000)
    return () => clearInterval(t)
  }, [tocando])

  useEffect(() => {
    localStorage.setItem('oficina.spotify.volume', String(volume))
    player.current?.setVolume(volume).catch(() => {})
  }, [volume])

  /** Executa um comando mostrando o erro na tela, se houver */
  async function tentar(f: () => Promise<unknown>) {
    try { setErro(''); await f() } catch (e) { setErro((e as Error).message) }
  }

  function exigirAparelho() {
    if (!aparelho) throw new Error('O tocador ainda está ligando. Tente de novo em alguns segundos.')
    // Navegadores só deixam tocar som depois de um clique: isto "destrava" o áudio
    player.current?.activateElement().catch(() => {})
    return aparelho
  }

  async function tocar(item: ItemSpotify) {
    await tentar(async () => {
      const id = exigirAparelho()
      await apiSpotify(`/me/player/play?device_id=${id}`, {
        metodo: 'PUT',
        corpo: item.tipo === 'musica' ? { uris: [item.uri] } : { context_uri: item.uri },
      })
    })
  }

  /** Puxa para o sistema o que está tocando em outro aparelho (ex.: o celular) */
  async function trazerParaCa() {
    await tentar(async () => {
      const id = exigirAparelho()
      await apiSpotify('/me/player', { metodo: 'PUT', corpo: { device_ids: [id], play: true } })
    })
  }

  async function minhasPlaylists(): Promise<ItemSpotify[]> {
    const r = await apiSpotify<{ items: { uri: string; name: string; owner: { display_name: string }; images: { url: string }[] | null }[] }>(
      '/me/playlists?limit=50')
    return (r?.items ?? []).filter(Boolean).map((p) => ({
      uri: p.uri, nome: p.name, detalhe: p.owner.display_name, capa: p.images?.[0]?.url, tipo: 'playlist' as const,
    }))
  }

  async function pesquisar(texto: string): Promise<ItemSpotify[]> {
    if (!texto.trim()) return []
    type Img = { url: string }[] | null
    const r = await apiSpotify<{
      tracks?: { items: { uri: string; name: string; artists: { name: string }[]; album: { images: Img } }[] }
      playlists?: { items: ({ uri: string; name: string; owner: { display_name: string }; images: Img } | null)[] }
      albums?: { items: { uri: string; name: string; artists: { name: string }[]; images: Img }[] }
    }>(`/search?type=track,playlist,album&limit=8&q=${encodeURIComponent(texto)}`)
    return [
      ...(r?.tracks?.items ?? []).map((t) => ({
        uri: t.uri, nome: t.name, detalhe: t.artists.map((a) => a.name).join(', '), capa: t.album.images?.[0]?.url, tipo: 'musica' as const,
      })),
      ...(r?.playlists?.items ?? []).filter((p) => !!p).map((p) => ({
        uri: p!.uri, nome: p!.name, detalhe: `Playlist · ${p!.owner.display_name}`, capa: p!.images?.[0]?.url, tipo: 'playlist' as const,
      })),
      ...(r?.albums?.items ?? []).map((a) => ({
        uri: a.uri, nome: a.name, detalhe: `Álbum · ${a.artists.map((x) => x.name).join(', ')}`, capa: a.images?.[0]?.url, tipo: 'album' as const,
      })),
    ]
  }

  const p = () => player.current
  return (
    <SpotifyContexto.Provider value={{
      configurado: spotifyConfigurado, conectado, pronto: !!aparelho, erro, faixa, tocando, posicao, duracao, volume,
      conectar: () => { conectarSpotify().catch((e) => setErro((e as Error).message)) },
      desconectar,
      alternarPlay: () => { p()?.activateElement().catch(() => {}); p()?.togglePlay().catch(() => {}) },
      pausar: () => { p()?.pause().catch(() => {}) },
      anterior: () => { p()?.previousTrack().catch(() => {}) },
      proxima: () => { p()?.nextTrack().catch(() => {}) },
      buscar: (s) => { setPosicao(s); p()?.seek(s * 1000).catch(() => {}) },
      mudarVolume: setVolume,
      tocar, trazerParaCa, minhasPlaylists, pesquisar,
      limparErro: () => setErro(''),
    }}>
      {children}
    </SpotifyContexto.Provider>
  )
}

export function useSpotify() {
  const ctx = useContext(SpotifyContexto)
  if (!ctx) throw new Error('useSpotify precisa estar dentro de <SpotifyProvider>')
  return ctx
}
