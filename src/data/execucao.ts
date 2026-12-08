// =====================================================================
// EXECUÇÃO DO SERVIÇO: funções usadas pelo MECÂNICO.
// Nenhuma destas funções devolve preço, custo ou total.
// =====================================================================
import { db } from './db'
import { registrarHistorico } from './historico'
import { garantirOS, acoesDisponiveis, type AcaoDisponivel } from './kanban'
import type { Avaria, Checklist, Etapa, TipoVeiculo } from './tipos'

export interface DadosExecucao {
  cartaoId: number
  etapa: Etapa
  etapaDesde: number
  codigo: string
  veiculo: { placa: string; marca: string; modelo: string; ano: string; cor: string; tipo: TipoVeiculo }
  cliente: { nome: string; telefone: string }
  mecanico: string
  ficha: {
    km: number; combustivel: number; checklist: Checklist; objetos: string
    reclamacao: string; avarias: Avaria[]; fotos: string[]
  }
  // Dados do "serviço" (a OS por trás, mas sem número nem valores)
  temOS: boolean
  paga: boolean
  tempoTrabalhadoMs: number
  trabalhandoDesde: number | null
  observacoes: string
  fotosAntes: string[]
  fotosDepois: string[]
  servicos: { id: number; descricao: string }[]
  pecas: { id: number; nome: string; quantidade: number }[]
  acoes: AcaoDisponivel[]
}

export async function obterExecucao(cartaoId: number): Promise<DadosExecucao | null> {
  const cartao = await db.cartoes.get(cartaoId)
  if (!cartao) return null
  const [veiculo, cliente, ficha, mecanico] = await Promise.all([
    db.veiculos.get(cartao.veiculoId),
    db.clientes.get(cartao.clienteId),
    db.fichas.get(cartao.fichaId),
    db.usuarios.get(cartao.mecanicoId),
  ])
  const os = cartao.osId ? await db.ordens.get(cartao.osId) : undefined
  const servicos = os ? await db.itensServico.where('osId').equals(os.id!).toArray() : []
  const pecas = os ? await db.itensPeca.where('osId').equals(os.id!).toArray() : []

  return {
    cartaoId,
    etapa: cartao.etapa,
    etapaDesde: cartao.etapaDesde,
    codigo: cartao.codigo,
    veiculo: {
      placa: veiculo?.placa ?? '?', marca: veiculo?.marca ?? '', modelo: veiculo?.modelo ?? '',
      ano: veiculo?.ano ?? '', cor: veiculo?.cor ?? '', tipo: veiculo?.tipo ?? 'carro',
    },
    cliente: { nome: cliente?.nome ?? '', telefone: cliente?.telefone ?? '' },
    mecanico: mecanico?.nome ?? '',
    ficha: {
      km: ficha?.km ?? 0,
      combustivel: ficha?.combustivel ?? 0,
      checklist: ficha?.checklist ?? { estepe: false, macaco: false, triangulo: false, documento: false },
      objetos: ficha?.objetos ?? '',
      reclamacao: ficha?.reclamacao ?? '',
      avarias: ficha?.avarias ?? [],
      fotos: ficha?.fotos ?? [],
    },
    temOS: !!os,
    paga: os?.status === 'paga',
    tempoTrabalhadoMs: os?.tempoTrabalhadoMs ?? 0,
    trabalhandoDesde: os?.trabalhandoDesde ?? null,
    observacoes: os?.observacoesMecanico ?? '',
    fotosAntes: os?.fotosAntes ?? [],
    fotosDepois: os?.fotosDepois ?? [],
    // Só repassamos descrição/nome/quantidade: os preços ficam de fora de propósito
    servicos: servicos.map((s) => ({ id: s.id!, descricao: s.descricao })),
    pecas: pecas.map((p) => ({ id: p.id!, nome: p.nome, quantidade: p.quantidade })),
    acoes: acoesDisponiveis(cartao.etapa, !!os?.trabalhandoDesde, !!os?.tempoTrabalhadoMs),
  }
}

/** Busca (ou cria) a OS do cartão, recusando alterações depois de paga */
async function osEditavel(cartaoId: number) {
  const cartao = await db.cartoes.get(cartaoId)
  if (!cartao) throw new Error('Veículo não encontrado.')
  const os = await garantirOS(cartao)
  if (os.status === 'paga') throw new Error('Este serviço já foi fechado pelo financeiro.')
  const veiculo = await db.veiculos.get(cartao.veiculoId)
  return { cartao, os, placa: veiculo?.placa ?? '?' }
}

const TABELAS = () => [db.cartoes, db.ordens, db.itensServico, db.itensPeca, db.pecas, db.catalogo, db.historico, db.veiculos, db.fichas]

/** Adiciona um serviço: do catálogo (pelo id) ou livre (pela descrição) */
export async function adicionarServicoExecucao(cartaoId: number, item: { catalogoId?: number; descricao?: string }) {
  await db.transaction('rw', TABELAS(), async () => {
    const { cartao, os, placa } = await osEditavel(cartaoId)
    let descricao = item.descricao?.trim() ?? ''
    let preco = 0
    if (item.catalogoId) {
      const s = await db.catalogo.get(item.catalogoId)
      if (!s) throw new Error('Serviço não encontrado no catálogo.')
      descricao = s.nome
      preco = s.preco // o preço vem do catálogo, mas o mecânico não vê
    }
    if (!descricao) throw new Error('Descreva o serviço.')
    await db.itensServico.add({
      osId: os.id!, catalogoId: item.catalogoId, descricao, preco,
      mecanicoId: cartao.mecanicoId, criadoEm: Date.now(),
    })
    await registrarHistorico('Registrou serviço', `${placa}: ${descricao}`)
  })
}

export async function removerServicoExecucao(itemId: number) {
  await db.transaction('rw', TABELAS(), async () => {
    const item = await db.itensServico.get(itemId)
    if (!item) return
    const os = await db.ordens.get(item.osId)
    if (os?.status === 'paga') throw new Error('Este serviço já foi fechado pelo financeiro.')
    await db.itensServico.delete(itemId)
    await registrarHistorico('Removeu serviço', item.descricao)
  })
}

/** Adiciona peça usada e BAIXA O ESTOQUE automaticamente */
export async function adicionarPecaExecucao(cartaoId: number, pecaId: number, quantidade: number) {
  if (!(quantidade > 0)) throw new Error('Informe uma quantidade válida.')
  await db.transaction('rw', TABELAS(), async () => {
    const { os, placa } = await osEditavel(cartaoId)
    const peca = await db.pecas.get(pecaId)
    if (!peca) throw new Error('Peça não encontrada.')
    if (peca.quantidade < quantidade) {
      throw new Error(`Estoque insuficiente: só há ${peca.quantidade} unidade(s) de ${peca.nome}.`)
    }
    // Baixa no estoque
    await db.pecas.update(pecaId, { quantidade: peca.quantidade - quantidade })
    // Se a mesma peça já foi lançada, só soma a quantidade
    const existente = await db.itensPeca.where('osId').equals(os.id!).filter((p) => p.pecaId === pecaId).first()
    if (existente) {
      await db.itensPeca.update(existente.id!, { quantidade: existente.quantidade + quantidade })
    } else {
      await db.itensPeca.add({ osId: os.id!, pecaId, nome: peca.nome, quantidade, precoUnitario: peca.venda })
    }
    await registrarHistorico('Usou peça do estoque', `${placa}: ${quantidade}× ${peca.nome}`)
  })
}

/** Remove a peça lançada e DEVOLVE ao estoque */
export async function removerPecaExecucao(itemId: number) {
  await db.transaction('rw', TABELAS(), async () => {
    const item = await db.itensPeca.get(itemId)
    if (!item) return
    const os = await db.ordens.get(item.osId)
    if (os?.status === 'paga') throw new Error('Este serviço já foi fechado pelo financeiro.')
    if (item.pecaId) {
      const peca = await db.pecas.get(item.pecaId)
      if (peca) await db.pecas.update(peca.id!, { quantidade: peca.quantidade + item.quantidade })
    }
    await db.itensPeca.delete(itemId)
    await registrarHistorico('Devolveu peça ao estoque', `${item.quantidade}× ${item.nome}`)
  })
}

export async function salvarObservacoesExecucao(cartaoId: number, texto: string) {
  await db.transaction('rw', TABELAS(), async () => {
    const { os } = await osEditavel(cartaoId)
    await db.ordens.update(os.id!, { observacoesMecanico: texto })
  })
}

export async function adicionarFotoExecucao(cartaoId: number, momento: 'antes' | 'depois', foto: string) {
  await db.transaction('rw', TABELAS(), async () => {
    const { os } = await osEditavel(cartaoId)
    if (momento === 'antes') await db.ordens.update(os.id!, { fotosAntes: [...os.fotosAntes, foto] })
    else await db.ordens.update(os.id!, { fotosDepois: [...os.fotosDepois, foto] })
  })
}

export async function removerFotoExecucao(cartaoId: number, momento: 'antes' | 'depois', indice: number) {
  await db.transaction('rw', TABELAS(), async () => {
    const { os } = await osEditavel(cartaoId)
    const lista = (momento === 'antes' ? os.fotosAntes : os.fotosDepois).filter((_, i) => i !== indice)
    await db.ordens.update(os.id!, momento === 'antes' ? { fotosAntes: lista } : { fotosDepois: lista })
  })
}
