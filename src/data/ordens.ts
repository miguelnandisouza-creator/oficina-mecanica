// =====================================================================
// ORDENS DE SERVIÇO: funções do FINANCEIRO e da GERÊNCIA (com valores)
// O mecânico NUNCA usa estas funções; ele usa as de execucao.ts.
// =====================================================================
import { porId, porIds, q, supabase, todos } from './supabase'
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

/** Itens (serviços e peças) de várias OS de uma vez */
async function itensDasOS(osIds: number[]) {
  if (!osIds.length) return { servicos: [] as ItemServico[], pecas: [] as ItemPeca[] }
  const servicos: ItemServico[] = []
  const pecas: ItemPeca[] = []
  for (let i = 0; i < osIds.length; i += 200) {
    const parte = osIds.slice(i, i + 200)
    const [s, p] = await Promise.all([
      todos<ItemServico>((de, ate) => supabase.from('itens_servico').select('*').in('osId', parte).order('id').range(de, ate)),
      todos<ItemPeca>((de, ate) => supabase.from('itens_peca').select('*').in('osId', parte).order('id').range(de, ate)),
    ])
    servicos.push(...s)
    pecas.push(...p)
  }
  return { servicos, pecas }
}

/** Total de várias OS de uma vez: devolve um mapa osId → total */
export async function calcularTotaisDasOS(osIds: number[]): Promise<Map<number, number>> {
  const ids = [...new Set(osIds)]
  const [ordens, { servicos, pecas }] = await Promise.all([
    porIds<OrdemServico>('ordens', ids, 'id, maoDeObra, desconto'),
    itensDasOS(ids),
  ])
  const totais = new Map<number, number>()
  for (const id of ids) {
    const os = ordens.get(id)
    if (!os) continue
    totais.set(id, calcularTotais(
      servicos.filter((s) => s.osId === id), pecas.filter((p) => p.osId === id), os.maoDeObra, os.desconto,
    ).total)
  }
  return totais
}

export async function calcularTotalDaOS(osId: number): Promise<number> {
  return (await calcularTotaisDasOS([osId])).get(osId) ?? 0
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
  const ordens = await todos<OrdemServico>((de, ate) => {
    let c = supabase.from('ordens').select('id, numero, cartaoId, status, criadaEm, pagaEm, maoDeObra, desconto')
    if (filtro !== 'todas') c = c.eq('status', filtro)
    return c.order('numero', { ascending: false }).range(de, ate)
  })
  const cartoes = await porIds<Cartao>('cartoes', ordens.map((o) => o.cartaoId), 'id, veiculoId, clienteId, etapa, codigo')
  const lista = [...cartoes.values()]
  const [veiculos, clientes, { servicos, pecas }] = await Promise.all([
    porIds<Veiculo>('veiculos', lista.map((c) => c.veiculoId), 'id, placa, marca, modelo'),
    porIds<Cliente>('clientes', lista.map((c) => c.clienteId), 'id, nome'),
    itensDasOS(ordens.map((o) => o.id!)),
  ])

  return ordens.map((o) => {
    const c = cartoes.get(o.cartaoId)
    const v = c ? veiculos.get(c.veiculoId) : undefined
    return {
      id: o.id!,
      numero: o.numero,
      status: o.status,
      criadaEm: o.criadaEm,
      pagaEm: o.pagaEm ?? undefined,
      placa: v?.placa ?? '?',
      veiculo: `${v?.marca ?? ''} ${v?.modelo ?? ''}`.trim(),
      cliente: (c && clientes.get(c.clienteId)?.nome) ?? '',
      etapa: c?.etapa ?? 'entrada',
      codigo: c?.codigo ?? '',
      total: calcularTotais(
        servicos.filter((s) => s.osId === o.id),
        pecas.filter((p) => p.osId === o.id),
        o.maoDeObra, o.desconto,
      ).total,
    }
  })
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
  const os = await porId<OrdemServico>('ordens', osId)
  if (!os) return null
  const cartao = await porId<Cartao>('cartoes', os.cartaoId)
  if (!cartao) return null
  const [ficha, veiculo, cliente, mecanico, { servicos, pecas }] = await Promise.all([
    porId<Ficha>('fichas', cartao.fichaId),
    porId<Veiculo>('veiculos', cartao.veiculoId),
    porId<Cliente>('clientes', cartao.clienteId),
    porId<{ nome: string }>('usuarios', cartao.mecanicoId, 'nome'),
    itensDasOS([osId]),
  ])
  return {
    os, cartao,
    ficha: ficha ?? undefined, veiculo: veiculo ?? undefined, cliente: cliente ?? undefined,
    mecanico: mecanico?.nome ?? '',
    servicos, pecas,
    totais: calcularTotais(servicos, pecas, os.maoDeObra, os.desconto),
  }
}

async function garantirNaoPaga(osId: number) {
  const os = await porId<OrdemServico>('ordens', osId, 'id, numero, status, cartaoId')
  if (!os) throw new Error('OS não encontrada.')
  if (os.status === 'paga') throw new Error('Esta OS já foi paga e não pode mais ser alterada.')
  return os
}

/** Atualiza os campos financeiros da OS */
export async function atualizarValoresOS(osId: number, dados: {
  maoDeObra?: number; desconto?: number; formaPagamento?: FormaPagamento; observacoesFinanceiro?: string
}) {
  const os = await garantirNaoPaga(osId)
  await q(supabase.from('ordens').update(dados).eq('id', osId))
  await registrarHistorico('Alterou OS', `OS nº ${os.numero}: ${Object.keys(dados).join(', ')}`)
}

export async function alterarPrecoServico(itemId: number, preco: number) {
  const item = await porId<ItemServico>('itens_servico', itemId)
  if (!item) return
  const os = await garantirNaoPaga(item.osId)
  await q(supabase.from('itens_servico').update({ preco }).eq('id', itemId))
  await registrarHistorico('Alterou preço de serviço', `OS nº ${os.numero}: ${item.descricao}`)
}

export async function alterarPrecoPeca(itemId: number, precoUnitario: number) {
  const item = await porId<ItemPeca>('itens_peca', itemId)
  if (!item) return
  const os = await garantirNaoPaga(item.osId)
  await q(supabase.from('itens_peca').update({ precoUnitario }).eq('id', itemId))
  await registrarHistorico('Alterou preço de peça', `OS nº ${os.numero}: ${item.nome}`)
}

/** O financeiro também pode incluir um serviço avulso direto na OS */
export async function adicionarServicoNaOS(osId: number, descricao: string, preco: number) {
  const os = await garantirNaoPaga(osId)
  const cartao = await porId<{ mecanicoId: number }>('cartoes', os.cartaoId, 'mecanicoId')
  await q(supabase.from('itens_servico').insert({
    osId, descricao, preco, mecanicoId: cartao?.mecanicoId ?? 0, criadoEm: Date.now(),
  }))
  await registrarHistorico('Adicionou serviço na OS', `OS nº ${os.numero}: ${descricao}`)
}

export async function removerServicoDaOS(itemId: number) {
  const item = await porId<ItemServico>('itens_servico', itemId)
  if (!item) return
  const os = await garantirNaoPaga(item.osId)
  await q(supabase.from('itens_servico').delete().eq('id', itemId))
  await registrarHistorico('Removeu serviço da OS', `OS nº ${os.numero}: ${item.descricao}`)
}

export async function marcarComoPaga(osId: number, forma: FormaPagamento) {
  const os = await garantirNaoPaga(osId)
  await q(supabase.from('ordens').update({ status: 'paga', pagaEm: Date.now(), formaPagamento: forma }).eq('id', osId))
  const total = await calcularTotalDaOS(osId)
  await registrarHistorico(
    'Marcou OS como paga',
    `OS nº ${os.numero}: ${NOME_FORMA_PAGAMENTO[forma]}, R$ ${total.toFixed(2).replace('.', ',')}`,
  )
}
