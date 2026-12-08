// Quadro Kanban: todos veem; só a gerência arrasta; o mecânico não vê valores.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContexto'
import { listarCartoesQuadro, listarMecanicos, listarTotaisDosCartoes, useDados, type CartaoQuadro, type TipoVeiculo } from '../data'
import QuadroKanban from '../componentes/QuadroKanban'
import { TIPOS_VEICULO } from '../componentes/Veiculo'
import { Carregando } from '../componentes/RotaProtegida'
import { useAgora } from '../utils/useAgora'

export default function Quadro() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const agora = useAgora(30_000)
  const [filtroMecanico, setFiltroMecanico] = useState<number | 0>(0)
  const [filtroTipo, setFiltroTipo] = useState<TipoVeiculo | ''>('')

  const cartoes = useDados(() => listarCartoesQuadro(), [])
  const mecanicos = useDados(listarMecanicos) ?? []
  const ehMecanico = usuario?.perfil === 'mecanico'
  // Valores em dinheiro: NEM são buscados quando quem está vendo é mecânico
  const totais = useDados(
    () => (ehMecanico ? Promise.resolve(undefined) : listarTotaisDosCartoes()),
    [ehMecanico],
  )

  if (!cartoes || !usuario) return <Carregando />

  const filtrados = cartoes.filter((c) =>
    (!filtroMecanico || c.mecanicoId === filtroMecanico) && (!filtroTipo || c.tipo === filtroTipo))

  function aoClicar(c: CartaoQuadro) {
    if (usuario!.perfil === 'financeiro') {
      if (c.osId) navegar(`/financeiro/os/${c.osId}`)
      else alert('Este veículo ainda não tem ordem de serviço.')
    } else {
      navegar(`/mecanico/veiculo/${c.id}`)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="titulo-pagina mr-auto">📋 Quadro da oficina</h1>
        <select className="campo w-auto" value={filtroMecanico} onChange={(e) => setFiltroMecanico(Number(e.target.value))}>
          <option value={0}>Todos os mecânicos</option>
          {mecanicos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
        </select>
        <select className="campo w-auto" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value as TipoVeiculo | '')}>
          <option value="">Todos os tipos</option>
          {TIPOS_VEICULO.map((t) => <option key={t.tipo} value={t.tipo}>{t.icone} {t.nome}</option>)}
        </select>
        <a href="/quadro/tv" target="_blank" className="btn-secundario">📺 Modo TV</a>
      </div>
      {usuario.perfil === 'gerencia' ? (
        <p className="text-sm text-zinc-500">💡 Como gerente, você pode arrastar os cartões entre as colunas.</p>
      ) : (
        <p className="text-sm text-zinc-500">Os cartões andam sozinhos conforme os botões de ação são usados.</p>
      )}
      <QuadroKanban
        cartoes={filtrados}
        agora={agora}
        totais={totais}
        podeArrastar={usuario.perfil === 'gerencia'}
        aoClicar={aoClicar}
      />
    </div>
  )
}
