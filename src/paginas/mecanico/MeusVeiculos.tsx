// Meus veículos: lista do mecânico, com o botão da PRÓXIMA AÇÃO bem grande
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contextos/AuthContexto'
import { acoesDisponiveis, executarAcao, listarMeusVeiculos, LIMITE_PARADO_MS, NOME_ETAPA, useDados, type CartaoQuadro } from '../../data'
import { COR_ETAPA } from '../../componentes/coresEtapas'
import { IconeVeiculo } from '../../componentes/Veiculo'
import { Carregando } from '../../componentes/RotaProtegida'
import { Vazio } from '../../componentes/ui'
import { duracao, placa } from '../../utils/formatar'
import { useAgora } from '../../utils/useAgora'

export default function MeusVeiculos() {
  const { usuario } = useAuth()
  const ehMecanico = usuario?.perfil === 'mecanico'
  const [verTodos, setVerTodos] = useState(!ehMecanico)
  const agora = useAgora(30_000)
  const lista = useDados(() => listarMeusVeiculos(verTodos ? null : usuario!.id), [verTodos, usuario?.id])

  if (!lista) return <Carregando />

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="titulo-pagina mr-auto">🔧 {verTodos ? 'Veículos na oficina' : 'Meus veículos'}</h1>
        {ehMecanico && (
          <div className="flex rounded-lg border border-zinc-300 p-1 dark:border-zinc-700">
            <button onClick={() => setVerTodos(false)} className={`btn px-3 py-1.5 ${!verTodos ? 'bg-destaque-500 text-white' : ''}`}>Meus</button>
            <button onClick={() => setVerTodos(true)} className={`btn px-3 py-1.5 ${verTodos ? 'bg-destaque-500 text-white' : ''}`}>Todos</button>
          </div>
        )}
      </div>

      <Link to="/mecanico/nova-ficha" className="btn-primario btn-grande w-full">＋ Nova ficha de entrada</Link>

      {lista.length === 0 ? (
        <Vazio texto={verTodos ? 'Nenhum veículo na oficina.' : 'Você não tem veículos no momento.'} icone="🅿️" />
      ) : (
        <ul className="space-y-3">
          {lista.map((c) => <ItemVeiculo key={c.id} c={c} agora={agora} />)}
        </ul>
      )}
    </div>
  )
}

function ItemVeiculo({ c, agora }: { c: CartaoQuadro; agora: number }) {
  const navegar = useNavigate()
  const [ocupado, setOcupado] = useState(false)
  const proxima = acoesDisponiveis(c.etapa, c.trabalhando, c.tempoTrabalhadoMs > 0)[0]
  const parado = agora - c.etapaDesde > LIMITE_PARADO_MS
  const cor = COR_ETAPA[c.etapa]

  async function fazerProximaAcao() {
    if (!proxima) return
    if (proxima.acao === 'finalizar' && !confirm('Finalizar o serviço e mandar para o teste final?')) return
    if (proxima.acao === 'entregar' && !confirm('Confirmar a entrega do veículo ao cliente?')) return
    setOcupado(true)
    try { await executarAcao(c.id, proxima.acao) } catch (e) { alert((e as Error).message) }
    setOcupado(false)
  }

  return (
    <li className={`cartao overflow-hidden border-l-8`} style={{ borderLeftColor: cor.hex }}>
      <button className="flex w-full items-start gap-3 p-4 text-left" onClick={() => navegar(`/mecanico/veiculo/${c.id}`)}>
        <IconeVeiculo tipo={c.tipo} className="text-4xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-2xl font-bold tracking-wider">{placa(c.placa)}</span>
            {c.trabalhando && <span className="selo animate-pulse bg-orange-500 text-white">● Trabalhando</span>}
            {parado && <span className="selo bg-red-600 text-white">⚠ Parado</span>}
          </div>
          <div className="text-zinc-500">{c.marca} {c.modelo} · {c.cliente}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span className={`selo ${cor.selo}`}>{NOME_ETAPA[c.etapa]}</span>
            <span className="text-zinc-500">há {duracao(agora - c.etapaDesde)}</span>
            <span className="text-zinc-400">· 🔧 {c.mecanico}</span>
          </div>
        </div>
        <span className="self-center text-2xl text-zinc-400">›</span>
      </button>
      {proxima && (
        <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
          <button onClick={fazerProximaAcao} disabled={ocupado}
            className={`btn-grande w-full ${proxima.estilo === 'sucesso' ? 'btn-sucesso' : 'btn-primario'}`}>
            {ocupado ? 'Aguarde…' : `▶ ${proxima.rotulo}`}
          </button>
        </div>
      )}
    </li>
  )
}
