// =====================================================================
// EXECUÇÃO DO SERVIÇO: funções usadas pelo MECÂNICO.
// Nenhuma destas funções devolve preço, custo ou total.
// =====================================================================
import { ajustarEstoque } from './estoque'
import { registrarHistorico } from './historico'
import { atualizarOS, garantirOS, acoesDisponiveis, type AcaoDisponivel } from './kanban'
import { notificarMudanca } from './reativo'
import { porId, q, supabase } from './supabase'
import type {
  Avaria, Cartao, Checklist, Cliente, Etapa, Ficha, ItemPeca, OrdemServico, TipoVeiculo, Veiculo,
} from './tipos'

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
  const cartao = await porId<Cartao>('cartoes', cartaoId)
  if (!cartao) return null
  // Só as colunas sem dinheiro: preço, custo e totais NUNCA são pedidos ao banco aqui
  const [veiculo, cliente, ficha, mecanico, os] = await Promise.all([
    porId<Veiculo>('veiculos', cartao.veiculoId, 'placa, marca, modelo, ano, cor, tipo'),
    porId<Cliente>('clientes', cartao.clienteId, 'nome, telefone'),
    porId<Ficha>('fichas', cartao.fichaId, 'km, combustivel, checklist, objetos, reclamacao, avarias, fotos'),
    porId<{ nome: string }>('usuarios', cartao.mecanicoId, 'nome'),
    porId<OrdemServico>('ordens', cartao.osId,
      'id, status, tempoTrabalhadoMs, trabalhandoDesde, observacoesMecanico, fotosAntes, fotosDepois'),
  ])
  const [servicos, pecas] = os
    ? await Promise.all([
        q<{ id: number; descricao: string }[]>(supabase.from('itens_servico').select('id, descricao').eq('osId', os.id!).order('id')),
        q<{ id: number; nome: string; quantidade: number }[]>(supabase.from('itens_peca').select('id, nome, quantidade').eq('osId', os.id!).order('id')),
      ])
    : [[], []]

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
    servicos,
    pecas,
    acoes: acoesDisponiveis(cartao.etapa, !!os?.trabalhandoDesde, !!os?.tempoTrabalhadoMs),
  }
}

/** Busca (ou cria) a OS do cartão, recusando alterações depois de paga */
async function osEditavel(cartaoId: number) {
  const cartao = await porId<Cartao>('cartoes', cartaoId)
  if (!cartao) throw new Error('Veículo não encontrado.')
  const os = await garantirOS(cartao)
  if (os.status === 'paga') throw new Error('Este serviço já foi fechado pelo financeiro.')
  const veiculo = await porId<{ placa: string }>('veiculos', cartao.veiculoId, 'placa')
  return { cartao, os, placa: veiculo?.placa ?? '?' }
}

async function recusarSePaga(osId: number) {
  const os = await porId<{ status: string }>('ordens', osId, 'status')
  if (os?.status === 'paga') throw new Error('Este serviço já foi fechado pelo financeiro.')
}

/** Adiciona um serviço: do catálogo (pelo id) ou livre (pela descrição) */
export async function adicionarServicoExecucao(cartaoId: number, item: { catalogoId?: number; descricao?: string }) {
  const { cartao, os, placa } = await osEditavel(cartaoId)
  let descricao = item.descricao?.trim() ?? ''
  let preco = 0
  if (item.catalogoId) {
    const s = await porId<{ nome: string; preco: number }>('catalogo', item.catalogoId, 'nome, preco')
    if (!s) throw new Error('Serviço não encontrado no catálogo.')
    descricao = s.nome
    preco = s.preco // o preço vem do catálogo e é gravado, mas não volta para a tela do mecânico
  }
  if (!descricao) throw new Error('Descreva o serviço.')
  await q(supabase.from('itens_servico').insert({
    osId: os.id!, catalogoId: item.catalogoId ?? null, descricao, preco,
    mecanicoId: cartao.mecanicoId, criadoEm: Date.now(),
  }))
  await registrarHistorico('Registrou serviço', `${placa}: ${descricao}`)
}

export async function removerServicoExecucao(itemId: number) {
  const item = await porId<{ osId: number; descricao: string }>('itens_servico', itemId, 'osId, descricao')
  if (!item) return
  await recusarSePaga(item.osId)
  await q(supabase.from('itens_servico').delete().eq('id', itemId))
  await registrarHistorico('Removeu serviço', item.descricao)
}

/** Adiciona peça usada e BAIXA O ESTOQUE automaticamente */
export async function adicionarPecaExecucao(cartaoId: number, pecaId: number, quantidade: number) {
  if (!(quantidade > 0)) throw new Error('Informe uma quantidade válida.')
  const { os, placa } = await osEditavel(cartaoId)
  const peca = await porId<{ nome: string; venda: number }>('pecas', pecaId, 'nome, venda')
  if (!peca) throw new Error('Peça não encontrada.')
  // Baixa no estoque: feita no servidor, recusa se não houver quantidade suficiente
  await ajustarEstoque(pecaId, -quantidade)
  try {
    // Se a mesma peça já foi lançada, só soma a quantidade
    const existentes = await q<{ id: number; quantidade: number }[]>(
      supabase.from('itens_peca').select('id, quantidade').eq('osId', os.id!).eq('pecaId', pecaId).limit(1),
    )
    if (existentes[0]) {
      await q(supabase.from('itens_peca').update({ quantidade: existentes[0].quantidade + quantidade }).eq('id', existentes[0].id))
    } else {
      await q(supabase.from('itens_peca').insert({ osId: os.id!, pecaId, nome: peca.nome, quantidade, precoUnitario: peca.venda }))
    }
  } catch (e) {
    await ajustarEstoque(pecaId, quantidade) // deu erro ao lançar: devolve ao estoque
    throw e
  }
  await registrarHistorico('Usou peça do estoque', `${placa}: ${quantidade}× ${peca.nome}`)
}

/** Remove a peça lançada e DEVOLVE ao estoque */
export async function removerPecaExecucao(itemId: number) {
  const item = await porId<ItemPeca>('itens_peca', itemId, 'osId, pecaId, nome, quantidade')
  if (!item) return
  await recusarSePaga(item.osId)
  await q(supabase.from('itens_peca').delete().eq('id', itemId))
  if (item.pecaId) {
    try { await ajustarEstoque(item.pecaId, item.quantidade) } catch { /* a peça foi excluída do cadastro */ }
  }
  await registrarHistorico('Devolveu peça ao estoque', `${item.quantidade}× ${item.nome}`)
}

export async function salvarObservacoesExecucao(cartaoId: number, texto: string) {
  const { os } = await osEditavel(cartaoId)
  await atualizarOS(os.id!, { observacoesMecanico: texto })
  notificarMudanca()
}

export async function adicionarFotoExecucao(cartaoId: number, momento: 'antes' | 'depois', foto: string) {
  const { os } = await osEditavel(cartaoId)
  if (momento === 'antes') await atualizarOS(os.id!, { fotosAntes: [...(os.fotosAntes ?? []), foto] })
  else await atualizarOS(os.id!, { fotosDepois: [...(os.fotosDepois ?? []), foto] })
  notificarMudanca()
}

export async function removerFotoExecucao(cartaoId: number, momento: 'antes' | 'depois', indice: number) {
  const { os } = await osEditavel(cartaoId)
  const lista = ((momento === 'antes' ? os.fotosAntes : os.fotosDepois) ?? []).filter((_, i) => i !== indice)
  await atualizarOS(os.id!, momento === 'antes' ? { fotosAntes: lista } : { fotosDepois: lista })
  notificarMudanca()
}
