// Lista de ordens de serviço (financeiro), com filtros
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listarOrdens, NOME_ETAPA, NOME_STATUS_OS, useDados, type StatusOS } from '../../data'
import { Carregando } from '../../componentes/RotaProtegida'
import { Vazio } from '../../componentes/ui'
import { data, dinheiro, placa } from '../../utils/formatar'

export const COR_STATUS: Record<StatusOS, string> = {
  aberta: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200',
  aguardando_pagamento: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  paga: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
}

const FILTROS: { valor: StatusOS | 'todas'; rotulo: string }[] = [
  { valor: 'aberta', rotulo: 'Abertas' },
  { valor: 'aguardando_pagamento', rotulo: 'Aguardando pagamento' },
  { valor: 'paga', rotulo: 'Pagas' },
  { valor: 'todas', rotulo: 'Todas' },
]

export default function ListaOS() {
  const [filtro, setFiltro] = useState<StatusOS | 'todas'>('aguardando_pagamento')
  const [busca, setBusca] = useState('')
  const ordens = useDados(() => listarOrdens(filtro), [filtro])

  const termo = busca.trim().toLowerCase()
  const filtradas = (ordens ?? []).filter((o) =>
    !termo || o.placa.toLowerCase().includes(termo.replace('-', '')) || o.cliente.toLowerCase().includes(termo) ||
    String(o.numero).includes(termo))
  const soma = filtradas.reduce((s, o) => s + o.total, 0)

  return (
    <div className="space-y-4">
      <h1 className="titulo-pagina">💰 Ordens de serviço</h1>

      <div className="flex flex-wrap items-center gap-2">
        {FILTROS.map((f) => (
          <button key={f.valor} onClick={() => setFiltro(f.valor)}
            className={`btn ${filtro === f.valor ? 'bg-destaque-500 text-white' : 'btn-secundario'}`}>
            {f.rotulo}
          </button>
        ))}
        <input className="campo ml-auto w-full sm:w-64" placeholder="🔎 Placa, cliente ou nº"
          value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      {!ordens ? <Carregando /> : filtradas.length === 0 ? <Vazio texto="Nenhuma OS encontrada." /> : (
        <>
          <p className="text-sm text-zinc-500">{filtradas.length} OS · total {dinheiro(soma)}</p>

          {/* Tabela (computador) */}
          <div className="cartao hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="p-3">Nº</th><th className="p-3">Data</th><th className="p-3">Placa</th>
                  <th className="p-3">Veículo</th><th className="p-3">Cliente</th><th className="p-3">Etapa</th>
                  <th className="p-3">Situação</th><th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filtradas.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className="p-3 font-semibold"><Link className="text-destaque-600 hover:underline" to={`/financeiro/os/${o.id}`}>#{o.numero}</Link></td>
                    <td className="p-3">{data(o.pagaEm ?? o.criadaEm)}</td>
                    <td className="p-3 font-mono font-semibold">{placa(o.placa)}</td>
                    <td className="p-3">{o.veiculo}</td>
                    <td className="p-3">{o.cliente}</td>
                    <td className="p-3 text-zinc-500">{NOME_ETAPA[o.etapa]}</td>
                    <td className="p-3"><span className={`selo ${COR_STATUS[o.status]}`}>{NOME_STATUS_OS[o.status]}</span></td>
                    <td className="p-3 text-right font-semibold tabular-nums">{dinheiro(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cartões (celular) */}
          <ul className="space-y-2 md:hidden">
            {filtradas.map((o) => (
              <li key={o.id}>
                <Link to={`/financeiro/os/${o.id}`} className="cartao block p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">OS #{o.numero} · <span className="font-mono">{placa(o.placa)}</span></span>
                    <span className="font-bold">{dinheiro(o.total)}</span>
                  </div>
                  <div className="text-sm text-zinc-500">{o.cliente} · {o.veiculo}</div>
                  <span className={`selo mt-1 ${COR_STATUS[o.status]}`}>{NOME_STATUS_OS[o.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
