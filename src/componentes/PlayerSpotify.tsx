// Barra do rodapé no modo Spotify: o "controle remoto" do aparelho Spotify da oficina
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useSpotify, type ItemSpotify } from '../contextos/SpotifyContexto'

function mmss(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

/** Painel que abre para cima: suas playlists e busca */
function PainelMusicas({ fechar }: { fechar: () => void }) {
  const sp = useSpotify()
  const [aba, setAba] = useState<'playlists' | 'buscar'>('playlists')
  const [texto, setTexto] = useState('')
  const [itens, setItens] = useState<ItemSpotify[] | null>(null)
  const [erro, setErro] = useState('')

  async function carregar(f: () => Promise<ItemSpotify[]>) {
    setItens(null)
    setErro('')
    try { setItens(await f()) } catch (e) { setErro((e as Error).message); setItens([]) }
  }

  useEffect(() => {
    if (aba === 'playlists') carregar(sp.minhasPlaylists)
    else setItens([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aba])

  function aoBuscar(e: FormEvent) {
    e.preventDefault()
    carregar(() => sp.pesquisar(texto))
  }

  return (
    <div className="absolute bottom-full right-2 mb-2 w-[min(26rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex items-center gap-1 border-b border-zinc-200 p-2 dark:border-zinc-800">
        {(['playlists', 'buscar'] as const).map((a) => (
          <button key={a} onClick={() => setAba(a)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${aba === a ? 'bg-green-600 text-white' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
            {a === 'playlists' ? 'Minhas playlists' : '🔎 Buscar'}
          </button>
        ))}
        <button className="ml-auto px-2 text-zinc-400 hover:text-zinc-700" onClick={fechar} aria-label="Fechar">✕</button>
      </div>

      {aba === 'buscar' && (
        <form onSubmit={aoBuscar} className="flex gap-2 border-b border-zinc-200 p-2 dark:border-zinc-800">
          <input className="campo py-1.5" placeholder="Música, artista ou playlist" value={texto}
            onChange={(e) => setTexto(e.target.value)} autoFocus />
          <button className="btn-secundario px-3 text-sm" disabled={!texto.trim()}>Buscar</button>
        </form>
      )}

      <button className="w-full border-b border-zinc-200 p-2 text-left text-sm text-green-700 hover:bg-green-50 dark:border-zinc-800 dark:text-green-400 dark:hover:bg-green-950"
        onClick={() => { sp.trazerParaCa(); fechar() }}>
        📲 Tocar aqui o que está tocando no celular
      </button>

      <ul className="max-h-80 overflow-y-auto">
        {erro && <li className="p-3 text-sm text-red-600">{erro}</li>}
        {itens === null && <li className="p-4 text-center text-sm text-zinc-400">Carregando…</li>}
        {itens?.length === 0 && !erro && (
          <li className="p-4 text-center text-sm text-zinc-400">{aba === 'buscar' ? 'Digite e clique em Buscar.' : 'Nenhuma playlist.'}</li>
        )}
        {itens?.map((item) => (
          <li key={item.uri}>
            <button className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => { sp.tocar(item); fechar() }}>
              {item.capa
                ? <img src={item.capa} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />
                : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-zinc-200 dark:bg-zinc-800">🎵</span>}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{item.nome}</span>
                <span className="block truncate text-xs text-zinc-500">{item.detalhe}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function PlayerSpotify({ seletor }: { seletor: ReactNode }) {
  const sp = useSpotify()
  const [painelAberto, setPainelAberto] = useState(false)

  // Mensagem central quando ainda não dá para tocar
  let aviso: ReactNode = null
  if (!sp.configurado) {
    aviso = <span className="text-sm text-zinc-500">Falta configurar o Spotify (Client ID). Veja o README.</span>
  } else if (!sp.conectado) {
    aviso = <button className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700" onClick={sp.conectar}>Conectar com o Spotify</button>
  } else if (!sp.pronto) {
    aviso = <span className="text-sm text-zinc-500">Ligando o tocador do Spotify…</span>
  }

  return (
    <div className="nao-imprimir fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      {painelAberto && sp.pronto && <PainelMusicas fechar={() => setPainelAberto(false)} />}

      {sp.erro && (
        <div className="absolute bottom-full left-2 right-2 mb-2 flex items-start gap-2 rounded-lg bg-red-100 p-2 text-sm text-red-800 shadow dark:bg-red-950 dark:text-red-200 sm:left-auto sm:max-w-md">
          <span className="flex-1">{sp.erro}</span>
          <button onClick={sp.limparErro} aria-label="Fechar aviso">✕</button>
        </div>
      )}

      <div className="mx-auto flex h-20 max-w-screen-2xl items-center gap-2 px-3 sm:gap-4 lg:h-16">
        {/* Música atual */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:w-64 sm:flex-none">
          {seletor}
          {sp.faixa?.capa
            ? <img src={sp.faixa.capa} alt="" className={`h-10 w-10 shrink-0 rounded-lg object-cover ${sp.tocando ? '' : 'opacity-70'}`} />
            : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-600 text-xl text-white">🎧</span>}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{sp.faixa?.nome ?? 'Spotify'}</div>
            <div className="truncate text-xs text-zinc-500">
              {sp.faixa?.artistas ?? (sp.pronto ? 'Escolha uma playlist em "Músicas"' : '')}
            </div>
          </div>
        </div>

        {/* Controles */}
        <div className="flex flex-col items-center sm:flex-1">
          {aviso ?? (
            <>
              <div className="flex items-center gap-1">
                <button className="rounded-full p-2 text-lg hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" onClick={sp.anterior} disabled={!sp.faixa} aria-label="Anterior">⏮</button>
                <button className="flex h-10 w-10 items-center justify-center rounded-full bg-green-600 text-lg text-white hover:bg-green-700 disabled:opacity-40"
                  onClick={sp.alternarPlay} disabled={!sp.faixa} aria-label={sp.tocando ? 'Pausar' : 'Tocar'}>
                  {sp.tocando ? '⏸' : '▶'}
                </button>
                <button className="rounded-full p-2 text-lg hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" onClick={sp.proxima} disabled={!sp.faixa} aria-label="Próxima">⏭</button>
              </div>
              <div className="hidden w-full max-w-xl items-center gap-2 text-xs tabular-nums text-zinc-500 sm:flex">
                <span>{mmss(Math.min(sp.posicao, sp.duracao))}</span>
                <input type="range" className="flex-1 accent-green-600" min={0} max={sp.duracao || 0} step={1}
                  value={Math.min(sp.posicao, sp.duracao)} disabled={!sp.faixa} onChange={(e) => sp.buscar(Number(e.target.value))} aria-label="Progresso" />
                <span>{mmss(sp.duracao)}</span>
              </div>
            </>
          )}
        </div>

        {/* Volume, músicas e desconectar */}
        <div className="flex items-center gap-2">
          <span className="hidden text-sm md:inline">{sp.volume === 0 ? '🔇' : '🔉'}</span>
          <input type="range" className="hidden w-24 accent-green-600 md:block" min={0} max={1} step={0.05}
            value={sp.volume} onChange={(e) => sp.mudarVolume(Number(e.target.value))} aria-label="Volume" />
          {sp.pronto && (
            <button className={`btn-secundario px-3 ${painelAberto ? 'ring-2 ring-green-600' : ''}`} onClick={() => setPainelAberto(!painelAberto)} title="Escolher músicas">
              ☰<span className="hidden sm:inline">Músicas</span>
            </button>
          )}
          {sp.conectado && (
            <button className="hidden text-xs text-zinc-400 hover:text-red-500 lg:inline" onClick={sp.desconectar} title="Desconectar o Spotify">Sair</button>
          )}
        </div>
      </div>
    </div>
  )
}
