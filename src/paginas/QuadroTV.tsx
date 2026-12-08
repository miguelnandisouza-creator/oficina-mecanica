// Modo TV: quadro em tela cheia, sem menus, para ficar numa TV da oficina.
// Atualiza sozinho a cada 30 segundos.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarCartoesQuadro, obterOficina, useDados } from '../data'
import QuadroKanban from '../componentes/QuadroKanban'
import { hora } from '../utils/formatar'

const INTERVALO = 30_000

export default function QuadroTV() {
  // "versao" muda a cada 30 s e obriga a consulta a ser refeita
  const [versao, setVersao] = useState(0)
  const [atualizadoEm, setAtualizadoEm] = useState(Date.now())
  const [relogio, setRelogio] = useState(Date.now())

  useEffect(() => {
    const a = setInterval(() => { setVersao((v) => v + 1); setAtualizadoEm(Date.now()) }, INTERVALO)
    const r = setInterval(() => setRelogio(Date.now()), 1000)
    return () => { clearInterval(a); clearInterval(r) }
  }, [])

  const cartoes = useDados(() => listarCartoesQuadro(1), [versao])
  const oficina = useDados(obterOficina)

  function telaCheia() {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen().catch(() => {})
  }

  const ativos = cartoes?.filter((c) => c.etapa !== 'entregue').length ?? 0

  return (
    <div className="flex h-screen flex-col bg-zinc-950 p-3 text-zinc-100 dark">
      <header className="mb-3 flex items-center gap-4 px-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-destaque-500 text-2xl">🔧</span>
        <h1 className="text-2xl font-bold">{oficina?.nome ?? 'Oficina'}</h1>
        <span className="selo bg-destaque-500 text-sm text-white">{ativos} veículos no pátio</span>
        <div className="ml-auto flex items-center gap-4">
          <span className="text-sm text-zinc-500">Atualizado às {hora(atualizadoEm)}</span>
          <span className="font-mono text-3xl font-bold tabular-nums">
            {new Date(relogio).toLocaleTimeString('pt-BR')}
          </span>
          <button onClick={telaCheia} className="btn bg-zinc-800 text-zinc-200 hover:bg-zinc-700" title="Tela cheia">⛶</button>
          <Link to="/" className="btn bg-zinc-800 text-zinc-200 hover:bg-zinc-700" title="Sair do modo TV">✕</Link>
        </div>
      </header>
      <div className="min-h-0 flex-1">
        {cartoes && <QuadroKanban cartoes={cartoes} agora={atualizadoEm} modoTV />}
      </div>
    </div>
  )
}
