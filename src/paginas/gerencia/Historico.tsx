// Histórico de alterações: quem fez o quê e quando
import { useState } from 'react'
import { listarHistorico, useDados } from '../../data'
import { Carregando } from '../../componentes/RotaProtegida'
import { Vazio } from '../../componentes/ui'
import { dataHora } from '../../utils/formatar'

export default function Historico() {
  const registros = useDados(() => listarHistorico(500))
  const [busca, setBusca] = useState('')
  if (!registros) return <Carregando />

  const termo = busca.trim().toLowerCase()
  const filtrados = registros.filter((r) =>
    !termo || `${r.usuarioNome} ${r.acao} ${r.detalhe}`.toLowerCase().includes(termo))

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="titulo-pagina mr-auto">🕑 Histórico de alterações</h1>
        <input className="campo w-full sm:w-72" placeholder="🔎 Buscar (pessoa, ação, placa…)" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      {filtrados.length === 0 ? <Vazio texto="Nenhum registro." /> : (
        <ul className="cartao divide-y divide-zinc-100 dark:divide-zinc-800">
          {filtrados.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 p-3 text-sm">
              <span className="w-32 shrink-0 tabular-nums text-zinc-500">{dataHora(r.em)}</span>
              <span className="font-semibold">{r.usuarioNome}</span>
              <span className="text-destaque-600">{r.acao}</span>
              <span className="text-zinc-600 dark:text-zinc-400">{r.detalhe}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
