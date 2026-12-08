// Veículos e clientes
import { porId, q, supabase } from './supabase'
import type { Cliente, Etapa, Veiculo } from './tipos'

/** Deixa a placa num formato único: maiúsculas, sem traço nem espaço */
export function normalizarPlaca(placa: string) {
  return placa.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export interface PassagemAnterior {
  cartaoId: number
  data: number
  etapa: Etapa
  reclamacao: string
  km: number
  servicos: string[]
}

/**
 * Procura um veículo pela placa. Se existir, devolve o veículo, o dono
 * e o histórico de passagens anteriores pela oficina (sem valores).
 */
export async function buscarVeiculoPorPlaca(placa: string): Promise<{
  veiculo: Veiculo
  cliente: Cliente | undefined
  passagens: PassagemAnterior[]
} | null> {
  const p = normalizarPlaca(placa)
  if (p.length < 7) return null
  const veiculo = await q<Veiculo | null>(supabase.from('veiculos').select('*').eq('placa', p).maybeSingle())
  if (!veiculo) return null
  const cliente = await porId<Cliente>('clientes', veiculo.clienteId)
  const cartoes = await q<{ id: number; fichaId: number; osId: number | null; etapa: Etapa; criadoEm: number }[]>(
    supabase.from('cartoes').select('id, fichaId, osId, etapa, criadoEm')
      .eq('veiculoId', veiculo.id!).order('criadoEm', { ascending: false }),
  )
  if (!cartoes.length) return { veiculo, cliente: cliente ?? undefined, passagens: [] }

  // Busca as fichas e os serviços de todas as passagens de uma vez (sem preço)
  const fichas = await q<{ id: number; reclamacao: string; km: number }[]>(
    supabase.from('fichas').select('id, reclamacao, km').in('id', cartoes.map((c) => c.fichaId)),
  )
  const osIds = cartoes.map((c) => c.osId).filter((i): i is number => !!i)
  const servicos = osIds.length
    ? await q<{ osId: number; descricao: string }[]>(supabase.from('itens_servico').select('osId, descricao').in('osId', osIds).order('id'))
    : []

  const passagens: PassagemAnterior[] = cartoes.map((c) => {
    const ficha = fichas.find((f) => f.id === c.fichaId)
    return {
      cartaoId: c.id,
      data: c.criadoEm,
      etapa: c.etapa,
      reclamacao: ficha?.reclamacao ?? '',
      km: ficha?.km ?? 0,
      servicos: servicos.filter((s) => s.osId === c.osId).map((s) => s.descricao),
    }
  })
  return { veiculo, cliente: cliente ?? undefined, passagens }
}
