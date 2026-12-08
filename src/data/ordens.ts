// =====================================================================
// ORDENS DE SERVIÇO: funções do FINANCEIRO e da GERÊNCIA (com valores)
// O mecânico NUNCA usa estas funções; ele usa as de execucao.ts.
// =====================================================================
import { db } from './db'
import { registrarHistorico } from './historico'
import type {
  Cartao, Cliente, Etapa, Ficha, FormaPagamento, ItemPeca, ItemServico,
  OrdemServico, StatusOS, Veiculo,
} from './tipos'

export const NOME_STATUS_OS: Record<StatusOS, string> = {
  aberta: 'Aberta',
  aguardando_pagamento: 'Aguardando pagamento',
  paga: 'Paga',
}

export const NOME_FORMA_PAGAMENTO: Record<FormaPagamento, string> = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  boleto: 'Boleto',
}

export interface Totais {
  servicos: number
  pecas: number
  maoDeObra: number
  desconto: number
  total: number
}

/** Soma tudo: serviços + peças + mão de obra − desconto */
export function calcularTotais(
  servicos: Pick<ItemServico, 'preco'>[],
  pecas: Pick<ItemPeca, 'quantidade' | 'precoUnitario'>[],
  maoDeObra: number,
  desconto: number,
): Totais {
  const s = servicos.reduce((soma, i) => soma + (i.preco || 0), 0)
  const p = pecas.reduce((soma, i) => soma + i.quantidade * (i.precoUnitario || 0), 0)
  const total = Math.max(0, s + p + (maoDeObra || 0) - (desconto || 0))
  return { servicos: s, pecas: p, maoDeObra: maoDeObra || 0, desconto: desconto || 0, total }
}

export async function calcularTotalDaOS(osId: number): Promise<number> {
  const os = await db.ordens.get(osId)
  if (!os) return 0
  const servicos = await db.itensServico.where('osId').equals(osId).toArray()
  const pecas = await db.itensPeca.where('osId').equals(osId).toArray()
  return calcularTotais(servicos, pecas, os.maoDeObra, os.desconto).total
}

export interface LinhaListaOS {
  id: number
  numero: number
  status: StatusOS
  criadaEm: number
  pagaEm?: number
  placa: string
  veiculo: string
  cliente: string
  etapa: Etapa
  total: number
  codigo: string
}

/** Lista de OS para o financeiro, com filtro por situação */
export async function listarOrdens(filtro: StatusOS | 'todas' = 'todas'): Promise<LinhaListaOS[]> {
  const ordens = filtro === 'todas'
    ? await db.ordens.toArray()
    : await db.ordens.where('status').equals(filtro).toArray()
  ordens.sort((a, b) => b.numero - a.numero)

  const cartoes = await db.cartoes.bulkGet(ordens.map((o) => o.cartaoId))
  const veiculos = await db.veiculos.bulkGet(cartoes.map((c) => c?.veiculoId ?? -1))
  const clientes = await db.clientes.bulkGet(cartoes.map((c) => c?.clienteId ?? -1))
  const ids = ordens.map((o) => o.id!)
  const servicos = await db.itensServico.where('osId').anyOf(ids).toArray()
  const pecas = await db.itensPeca.where('osId').anyOf(ids).toArray()

  return ordens.map((o, i) => ({
    id: o.id!,
    numero: o.numero,
    status: o.status,
    criadaEm: o.criadaEm,
    pagaEm: o.pagaEm,
    placa: veiculos[i]?.placa ?? '?',
    veiculo: `${veiculos[i]?.marca ?? ''} ${veiculos[i]?.modelo ?? ''}`.trim(),
    cliente: clientes[i]?.nome ?? '',
    etapa: cartoes[i]?.etapa ?? 'entrada',
    codigo: cartoes[i]?.codigo ?? '',
    total: calcularTotais(
      servicos.filter((s) => s.osId === o.id),
      pecas.filter((p) => p.osId === o.id),
      o.maoDeObra, o.desconto,
    ).total,
  }))
}

export interface OrdemCompleta {
  os: OrdemServico
  cartao: Cartao
  ficha: Ficha | undefined
  veiculo: Veiculo | undefined
  cliente: Cliente | undefined
  mecanico: string
  servicos: ItemServico[]
  pecas: ItemPeca[]
  totais: Totais
}

/** Tudo de uma OS (com valores), para a tela de detalhe e impressão */
export async function obterOrdemCompleta(osId: number): Promise<OrdemCompleta | null> {
  const os = await db.ordens.get(osId)
  if (!os) return null
  const cartao = await db.cartoes.get(os.cartaoId)
  if (!cartao) return null
  const [ficha, veiculo, cliente, mecanico] = await Promise.all([
    db.fichas.get(cartao.fichaId),
    db.veiculos.get(cartao.veiculoId),
    db.clientes.get(cartao.clienteId),
    db.usuarios.get(cartao.mecanicoId),
  ])
  const servicos = await db.itensServico.where('osId').equals(osId).toArray()
  const pecas = await db.itensPeca.where('osId').equals(osId).toArray()
  return {
    os, cartao, ficha, veiculo, cliente,
    mecanico: mecanico?.nome ?? '',
    servicos, pecas,
    totais: calcularTotais(servicos, pecas, os.maoDeObra, os.desconto),
  }
}

async function garantirNaoPaga(osId: number) {
  const os = await db.ordens.get(osId)
  if (!os) throw new Error('OS não encontrada.')
  if (os.status === 'paga') throw new Error('Esta OS já foi paga e não pode mais ser alterada.')
  return os
}

/** Atualiza os campos financeiros da OS */
export async function atualizarValoresOS(osId: number, dados: {
  maoDeObra?: number; desconto?: number; formaPagamento?: FormaPagamento; observacoesFinanceiro?: string
}) {
  const os = await garantirNaoPaga(osId)
  await db.ordens.update(osId, dados)
  await registrarHistorico('Alterou OS', `OS nº ${os.numero}: ${Object.keys(dados).join(', ')}`)
}

export async function alterarPrecoServico(itemId: number, preco: number) {
  const item = await db.itensServico.get(itemId)
  if (!item) return
  const os = await garantirNaoPaga(item.osId)
  await db.itensServico.update(itemId, { preco })
  await registrarHistorico('Alterou preço de serviço', `OS nº ${os.numero}: ${item.descricao}`)
}

export async function alterarPrecoPeca(itemId: number, precoUnitario: number) {
  const item = await db.itensPeca.get(itemId)
  if (!item) return
  const os = await garantirNaoPaga(item.osId)
  await db.itensPeca.update(itemId, { precoUnitario })
  await registrarHistorico('Alterou preço de peça', `OS nº ${os.numero}: ${item.nome}`)
}

/** O financeiro também pode incluir um serviço avulso direto na OS */
export async function adicionarServicoNaOS(osId: number, descricao: string, preco: number) {
  const os = await garantirNaoPaga(osId)
  const cartao = await db.cartoes.get(os.cartaoId)
  await db.itensServico.add({ osId, descricao, preco, mecanicoId: cartao?.mecanicoId ?? 0, criadoEm: Date.now() })
  await registrarHistorico('Adicionou serviço na OS', `OS nº ${os.numero}: ${descricao}`)
}

export async function removerServicoDaOS(itemId: number) {
  const item = await db.itensServico.get(itemId)
  if (!item) return
  const os = await garantirNaoPaga(item.osId)
  await db.itensServico.delete(itemId)
  await registrarHistorico('Removeu serviço da OS', `OS nº ${os.numero}: ${item.descricao}`)
}

export async function marcarComoPaga(osId: number, forma: FormaPagamento) {
  const os = await garantirNaoPaga(osId)
  await db.ordens.update(osId, { status: 'paga', pagaEm: Date.now(), formaPagamento: forma })
  const total = await calcularTotalDaOS(osId)
  await registrarHistorico(
    'Marcou OS como paga',
    `OS nº ${os.numero}: ${NOME_FORMA_PAGAMENTO[forma]}, R$ ${total.toFixed(2).replace('.', ',')}`,
  )
}
