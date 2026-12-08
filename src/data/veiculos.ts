// Veículos e clientes
import { db } from './db'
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
  const veiculo = await db.veiculos.where('placa').equals(p).first()
  if (!veiculo) return null
  const cliente = await db.clientes.get(veiculo.clienteId)
  const cartoes = await db.cartoes.where('veiculoId').equals(veiculo.id!).toArray()
  cartoes.sort((a, b) => b.criadoEm - a.criadoEm)

  const passagens: PassagemAnterior[] = []
  for (const c of cartoes) {
    const ficha = await db.fichas.get(c.fichaId)
    const servicos = c.osId ? await db.itensServico.where('osId').equals(c.osId).toArray() : []
    passagens.push({
      cartaoId: c.id!,
      data: c.criadoEm,
      etapa: c.etapa,
      reclamacao: ficha?.reclamacao ?? '',
      km: ficha?.km ?? 0,
      servicos: servicos.map((s) => s.descricao),
    })
  }
  return { veiculo, cliente, passagens }
}
