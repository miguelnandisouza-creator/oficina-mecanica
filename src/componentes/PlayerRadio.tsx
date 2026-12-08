// Player fixo no rodapé: o "controle remoto" do rádio (o áudio fica no RadioContexto)
import { useRef, useState, type ReactNode } from 'react'
import { useRadio } from '../contextos/RadioContexto'
import { useSpotify } from '../contextos/SpotifyContexto'
import PlayerSpotify from './PlayerSpotify'

type Fonte = 'local' | 'spotify'

/** Escolhe entre o rádio local (músicas do computador) e o Spotify */
export default function PlayerRadio() {
  const radio = useRadio()
  const spotify = useSpotify()
  const [fonte, setFonte] = useState<Fonte>(() => (localStorage.getItem('oficina.fonte') as Fonte) || 'local')

  function trocar() {
    const nova: Fonte = fonte === 'local' ? 'spotify' : 'local'
    // Só uma fonte toca por vez
    if (nova === 'spotify') radio.pausar()
    else spotify.pausar()
    localStorage.setItem('oficina.fonte', nova)
    setFonte(nova)
  }

  const seletor = (
    <button onClick={trocar} title={fonte === 'local' ? 'Trocar para o Spotify' : 'Trocar para o rádio local'}
      className="shrink-0 rounded-lg border border-zinc-300 px-2 py-1 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
      {fonte === 'local' ? '🎧' : '📻'}<span className="hidden xl:inline">{fonte === 'local' ? ' Spotify' : ' Local'}</span>
    </button>
  )
  return fonte === 'spotify' ? <PlayerSpotify seletor={seletor} /> : <BarraRadioLocal seletor={seletor} />
}

function mmss(s: number) {
  if (!Number.isFinite(s)) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

function BarraRadioLocal({ seletor }: { seletor: ReactNode }) {
  const r = useRadio()
  const entrada = useRef<HTMLInputElement>(null)
  const [listaAberta, setListaAberta] = useState(false)
  const atual = r.lista[r.indice]

  const escolher = (
    <input ref={entrada} type="file" accept="audio/*" multiple hidden
      onChange={(e) => { if (e.target.files) r.adicionarArquivos(e.target.files); e.target.value = '' }} />
  )

  return (
    <div className="nao-imprimir fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      {escolher}

      {/* Lista de reprodução (abre para cima) */}
      {listaAberta && (
        <div className="absolute bottom-full right-2 mb-2 w-[min(24rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex items-center justify-between border-b border-zinc-200 p-3 dark:border-zinc-800">
            <span className="font-semibold">🎵 Lista de reprodução ({r.lista.length})</span>
            <div className="flex gap-1">
              <button className="btn-secundario px-2 py-1 text-xs" onClick={() => entrada.current?.click()}>＋ Adicionar</button>
              {r.lista.length > 0 && <button className="btn-secundario px-2 py-1 text-xs" onClick={r.limpar}>Limpar</button>}
            </div>
          </div>
          <ul className="max-h-72 overflow-y-auto">
            {r.lista.length === 0 && <li className="p-4 text-center text-sm text-zinc-400">Nenhuma música ainda.</li>}
            {r.lista.map((m, i) => (
              <li key={m.url} className={`flex items-center gap-2 px-3 py-2 text-sm ${i === r.indice ? 'bg-destaque-50 font-semibold text-destaque-700 dark:bg-destaque-700/20 dark:text-destaque-400' : ''}`}>
                <button className="flex-1 truncate text-left" onClick={() => r.tocarIndice(i)} title={m.nome}>
                  {i === r.indice && r.tocando ? '🔊 ' : `${i + 1}. `}{m.nome}
                </button>
                <button className="text-zinc-400 hover:text-red-500" onClick={() => r.remover(i)} aria-label="Remover">✕</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mx-auto flex h-20 max-w-screen-2xl items-center gap-2 px-3 sm:gap-4 lg:h-16">
        {/* Nome da música */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:w-64 sm:flex-none">
          {seletor}
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-destaque-500 text-xl text-white ${r.tocando ? 'animate-pulse' : ''}`}>📻</span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{atual ? atual.nome : 'Rádio da oficina'}</div>
            {!atual && (
              <button className="whitespace-nowrap text-xs text-destaque-600 hover:underline" onClick={() => entrada.current?.click()}>
                🎵 Escolher músicas
              </button>
            )}
            {atual && <div className="text-xs text-zinc-500">{r.indice + 1} de {r.lista.length}</div>}
          </div>
        </div>

        {/* Botões e barra de progresso */}
        <div className="flex flex-col items-center sm:flex-1">
          <div className="flex items-center gap-1">
            <button className="rounded-full p-2 text-lg hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" onClick={r.anterior} disabled={!r.lista.length} aria-label="Anterior">⏮</button>
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-destaque-500 text-lg text-white hover:bg-destaque-600 disabled:opacity-40"
              onClick={r.alternarPlay} disabled={!r.lista.length} aria-label={r.tocando ? 'Pausar' : 'Tocar'}>
              {r.tocando ? '⏸' : '▶'}
            </button>
            <button className="rounded-full p-2 text-lg hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" onClick={r.proxima} disabled={!r.lista.length} aria-label="Próxima">⏭</button>
          </div>
          <div className="hidden w-full max-w-xl items-center gap-2 text-xs tabular-nums text-zinc-500 sm:flex">
            <span>{mmss(r.tempo)}</span>
            <input type="range" className="flex-1 accent-orange-500" min={0} max={r.duracao || 0} step={0.5}
              value={r.tempo} disabled={!atual} onChange={(e) => r.buscar(Number(e.target.value))} aria-label="Progresso" />
            <span>{mmss(r.duracao)}</span>
          </div>
        </div>

        {/* Volume e lista */}
        <div className="flex items-center gap-2">
          <span className="hidden text-sm md:inline">{r.volume === 0 ? '🔇' : '🔉'}</span>
          <input type="range" className="hidden w-24 accent-orange-500 md:block" min={0} max={1} step={0.05}
            value={r.volume} onChange={(e) => r.mudarVolume(Number(e.target.value))} aria-label="Volume" />
          <button className={`btn-secundario px-3 ${listaAberta ? 'ring-2 ring-destaque-500' : ''}`}
            onClick={() => setListaAberta(!listaAberta)} title="Lista de reprodução">
            ☰<span className="hidden sm:inline">Lista</span>
          </button>
        </div>
      </div>

      {/* Barra de progresso fininha no celular */}
      {atual && (
        <div className="h-1 bg-zinc-200 sm:hidden dark:bg-zinc-800">
          <div className="h-full bg-destaque-500" style={{ width: `${r.duracao ? (r.tempo / r.duracao) * 100 : 0}%` }} />
        </div>
      )}
    </div>
  )
}
