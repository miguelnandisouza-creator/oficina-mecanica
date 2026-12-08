// =====================================================================
// QUADRO KANBAN: etapas, cartões e a "regra de negócio" de movimentação
// =====================================================================
import { porId, porIds, q, supabase, todos } from './supabase'
import { registrarHistorico } from './historico'
import { calcularTotaisDasOS } from './ordens'
import type { Cartao, Etapa, OrdemServico, TipoVeiculo, SituacaoOrcamento } from './tipos'

/** Ordem das colunas do quadro */
export const ORDEM_ETAPAS: Etapa[] = [
  'entrada', 'diagnostico', 'aguardando_aprovacao', 'em_servico',
  'aguardando_peca', 'teste_final', 'pronto', 'entregue',
]

export const NOME_ETAPA: Record<Etapa, string> = {
  entrada: 'Entrada',
  diagnostico: 'Em diagnóstico',
  aguardando_aprovacao: 'Aguardando aprovação do cliente',
  em_servico: 'Em serviço',
  aguardando_peca: 'Aguardando peça',
  teste_final: 'Teste final',
  pronto: 'Pronto para retirada',
  entregue: 'Entregue',
}

/** Quanto tempo um cartão pode ficar parado na mesma etapa antes do alerta (2 dias) */
export const LIMITE_PARADO_MS = 2 * 24 * 60 * 60 * 1000

// ---------------------------------------------------------------------
// Ações dos botões
// ---------------------------------------------------------------------
export type Acao =
  | 'iniciar_diagnostico' | 'enviar_orcamento' | 'iniciar_servico' | 'pausar' | 'retomar'
  | 'aguardar_peca' | 'finalizar' | 'aprovar_teste' | 'voltar_servico' | 'entregar'

export interface AcaoDisponivel {
  acao: Acao
  rotulo: string
  estilo: 'primario' | 'secundario' | 'sucesso' | 'perigo'
}

/**
 * Diz quais botões aparecem para um cartão, conforme a etapa em que ele está.
 * O primeiro da lista é sempre a "próxima ação" (o botão grande).
 */
export function acoesDisponiveis(etapa: Etapa, trabalhando: boolean, jaTrabalhou: boolean): AcaoDisponivel[] {
  switch (etapa) {
    case 'entrada':
      return [
        { acao: 'iniciar_diagnostico', rotulo: 'Iniciar diagnóstico', estilo: 'primario' },
        { acao: 'iniciar_servico', rotulo: 'Iniciar serviço direto', estilo: 'secundario' },
      ]
    case 'diagnostico':
      return [
        { acao: 'enviar_orcamento', rotulo: 'Enviar orçamento', estilo: 'primario' },
        { acao: 'iniciar_servico', rotulo: 'Iniciar serviço', estilo: 'secundario' },
      ]
    case 'aguardando_aprovacao':
      return [{ acao: 'iniciar_servico', rotulo: 'Cliente aprovou: iniciar serviço', estilo: 'primario' }]
    case 'em_servico':
      return trabalhando
        ? [
            { acao: 'finalizar', rotulo: 'Finalizar serviço', estilo: 'sucesso' },
            { acao: 'pausar', rotulo: 'Pausar', estilo: 'secundario' },
            { acao: 'aguardar_peca', rotulo: 'Aguardando peça', estilo: 'secundario' },
          ]
        : [
            { acao: 'retomar', rotulo: jaTrabalhou ? 'Retomar serviço' : 'Começar a trabalhar', estilo: 'primario' },
            { acao: 'aguardar_peca', rotulo: 'Aguardando peça', estilo: 'secundario' },
            { acao: 'finalizar', rotulo: 'Finalizar serviço', estilo: 'sucesso' },
          ]
    case 'aguardando_peca':
      return [{ acao: 'retomar', rotulo: 'Peça chegou: retomar', estilo: 'primario' }]
    case 'teste_final':
      return [
        { acao: 'aprovar_teste', rotulo: 'Teste OK: pronto para retirada', estilo: 'sucesso' },
        { acao: 'voltar_servico', rotulo: 'Voltar para o serviço', estilo: 'secundario' },
      ]
    case 'pronto':
      return [{ acao: 'entregar', rotulo: 'Entregar ao cliente', estilo: 'primario' }]
    case 'entregue':
      return []
  }
}

// ---------------------------------------------------------------------
// Funções internas
// ---------------------------------------------------------------------
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sem O/0 e I/1 para não confundir

export function gerarCodigo(): string {
  let c = ''
  for (let i = 0; i < 6; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)]
  return c
}

async function placaDoCartao(cartao: Cartao) {
  const v = await porId<{ placa: string }>('veiculos', cartao.veiculoId, 'placa')
  return v?.placa ?? '?'
}

async function obterCartao(cartaoId: number) {
  return porId<Cartao>('cartoes', cartaoId)
}

async function obterOS(osId: number | null | undefined) {
  return porId<OrdemServico>('ordens', osId)
}

/** Altera campos da OS ou do cartão */
export async function atualizarOS(osId: number, dados: Record<string, unknown>) {
  await q(supabase.from('ordens').update(dados).eq('id', osId))
}
async function atualizarCartao(cartaoId: number, dados: Record<string, unknown>) {
  await q(supabase.from('cartoes').update(dados).eq('id', cartaoId))
}

/** Cria a OS do cartão, se ainda não existir (o número vem do banco: 1001, 1002...) */
export async function garantirOS(cartao: Cartao): Promise<OrdemServico> {
  if (cartao.osId) {
    const existente = await obterOS(cartao.osId)
    if (existente) return existente
  }
  // Se outra tela acabou de criar a OS deste cartão, reaproveita
  const jaCriada = await q<OrdemServico[]>(supabase.from('ordens').select('*').eq('cartaoId', cartao.id!).limit(1))
  const os = jaCriada[0] ?? await q<OrdemServico>(supabase.from('ordens').insert({
    cartaoId: cartao.id!,
    status: 'aberta',
    criadaEm: Date.now(),
    maoDeObra: 0,
    desconto: 0,
    observacoesFinanceiro: '',
    observacoesMecanico: '',
    tempoTrabalhadoMs: 0,
    trabalhandoDesde: null,
    fotosAntes: [],
    fotosDepois: [],
  }).select('*').single())
  cartao.osId = os.id
  await atualizarCartao(cartao.id!, { osId: os.id })
  if (!jaCriada[0]) {
    await registrarHistorico('Criou OS (automático)', `OS nº ${os.numero}, veículo ${await placaDoCartao(cartao)}`)
  }
  return os
}

/**
 * Muda a etapa do cartão e mantém tudo coerente:
 * - para o cronômetro quando sai de "Em serviço"
 * - cria a OS ao entrar em "Em serviço"
 * - marca a OS como "aguardando pagamento" quando o serviço termina
 */
async function mudarEtapa(cartao: Cartao, nova: Etapa, iniciarCronometro = false) {
  const agora = Date.now()
  let os = await obterOS(cartao.osId)
  if (nova === 'em_servico' && !os) os = await garantirOS(cartao)

  if (os) {
    const mud: Record<string, unknown> = {}
    // Saiu de "em serviço" (ou pausou): soma o tempo trabalhado e para o relógio
    if (os.trabalhandoDesde && nova !== 'em_servico') {
      mud.tempoTrabalhadoMs = os.tempoTrabalhadoMs + (agora - os.trabalhandoDesde)
      mud.trabalhandoDesde = null
    }
    if (nova === 'em_servico' && iniciarCronometro && !os.trabalhandoDesde) mud.trabalhandoDesde = agora

    const servicoTerminado = nova === 'teste_final' || nova === 'pronto' || nova === 'entregue'
    if (servicoTerminado && os.status === 'aberta') {
      mud.status = 'aguardando_pagamento'
      mud.finalizadaEm = os.finalizadaEm ?? agora
    }
    if (!servicoTerminado && os.status === 'aguardando_pagamento') {
      mud.status = 'aberta'
      mud.finalizadaEm = null
    }
    if (Object.keys(mud).length) await atualizarOS(os.id!, mud)
  }

  if (cartao.etapa !== nova) {
    await atualizarCartao(cartao.id!, {
      etapa: nova,
      etapaDesde: agora,
      historicoEtapas: [...(cartao.historicoEtapas ?? []), { etapa: nova, em: agora }],
      ...(nova === 'entregue' ? { entregueEm: agora } : {}),
    })
  }
}

// ---------------------------------------------------------------------
// Funções públicas (usadas pelas telas)
// ---------------------------------------------------------------------

/** Executa um botão de ação de um cartão (Iniciar serviço, Pausar, Finalizar...) */
export async function executarAcao(cartaoId: number, acao: Acao) {
  const cartao = await obterCartao(cartaoId)
  if (!cartao) throw new Error('Cartão não encontrado.')
  const os = await obterOS(cartao.osId)
  const placa = await placaDoCartao(cartao)

  switch (acao) {
    case 'iniciar_diagnostico':
      await mudarEtapa(cartao, 'diagnostico')
      break
    case 'enviar_orcamento':
      await garantirOS(cartao)
      await atualizarCartao(cartaoId, { orcamento: 'pendente' })
      await mudarEtapa(cartao, 'aguardando_aprovacao')
      break
    case 'iniciar_servico':
      if (cartao.orcamento === 'pendente') await atualizarCartao(cartaoId, { orcamento: 'aprovado' })
      await mudarEtapa(cartao, 'em_servico', true)
      break
    case 'pausar':
      if (os?.trabalhandoDesde) {
        await atualizarOS(os.id!, {
          tempoTrabalhadoMs: os.tempoTrabalhadoMs + (Date.now() - os.trabalhandoDesde),
          trabalhandoDesde: null,
        })
      }
      break
    case 'retomar':
      await mudarEtapa(cartao, 'em_servico', true)
      break
    case 'aguardar_peca':
      await mudarEtapa(cartao, 'aguardando_peca')
      break
    case 'finalizar':
      await mudarEtapa(cartao, 'teste_final')
      break
    case 'voltar_servico':
      await mudarEtapa(cartao, 'em_servico', true)
      break
    case 'aprovar_teste':
      await mudarEtapa(cartao, 'pronto')
      break
    case 'entregar':
      await mudarEtapa(cartao, 'entregue')
      break
  }
  const rotulo = acoesDisponiveis(cartao.etapa, !!os?.trabalhandoDesde, !!os?.tempoTrabalhadoMs)
    .find((a) => a.acao === acao)?.rotulo ?? acao
  await registrarHistorico(rotulo, `Veículo ${placa}`)
}

/** Movimento manual (arrastar e soltar), permitido só para a gerência */
export async function moverCartao(cartaoId: number, novaEtapa: Etapa) {
  const cartao = await obterCartao(cartaoId)
  if (!cartao || cartao.etapa === novaEtapa) return
  await mudarEtapa(cartao, novaEtapa)
  await registrarHistorico(
    'Moveu cartão manualmente',
    `${await placaDoCartao(cartao)}: ${NOME_ETAPA[cartao.etapa]} → ${NOME_ETAPA[novaEtapa]}`,
  )
}

/** Dados que aparecem em cada cartão do quadro (sem valores em dinheiro) */
export interface CartaoQuadro {
  id: number
  etapa: Etapa
  etapaDesde: number
  criadoEm: number
  codigo: string
  placa: string
  marca: string
  modelo: string
  tipo: TipoVeiculo
  cliente: string
  mecanicoId: number
  mecanico: string
  trabalhando: boolean
  tempoTrabalhadoMs: number
  orcamento?: SituacaoOrcamento
  osId?: number
}

// Colunas do cartão que o quadro precisa (sem fotos nem assinatura, para ficar leve)
const COLUNAS_QUADRO = 'id, veiculoId, clienteId, mecanicoId, etapa, etapaDesde, criadoEm, entregueEm, codigo, osId, orcamento'

/**
 * Lista os cartões do quadro. Os "Entregues" aparecem só por alguns dias,
 * para a coluna não ficar enorme.
 */
export async function listarCartoesQuadro(diasEntregues = 3): Promise<CartaoQuadro[]> {
  const corte = Date.now() - diasEntregues * 24 * 60 * 60 * 1000
  const cartoes = await todos<Cartao>((de, ate) => supabase.from('cartoes').select(COLUNAS_QUADRO)
    .or(`etapa.neq.entregue,entregueEm.gte.${corte}`).order('id').range(de, ate))
  return montarCartoesQuadro(cartoes)
}

/** Veículos que estão com um mecânico (não entregues) */
export async function listarMeusVeiculos(mecanicoId: number | null): Promise<CartaoQuadro[]> {
  let consulta = supabase.from('cartoes').select(COLUNAS_QUADRO).neq('etapa', 'entregue')
  if (mecanicoId !== null) consulta = consulta.eq('mecanicoId', mecanicoId)
  const cartoes = await q<Cartao[]>(consulta.order('id'))
  const lista = await montarCartoesQuadro(cartoes)
  // Os que estão sendo trabalhados agora primeiro; depois por etapa
  return lista.sort((a, b) =>
    Number(b.trabalhando) - Number(a.trabalhando) ||
    ORDEM_ETAPAS.indexOf(a.etapa) - ORDEM_ETAPAS.indexOf(b.etapa) ||
    a.etapaDesde - b.etapaDesde)
}

async function montarCartoesQuadro(cartoes: Cartao[]): Promise<CartaoQuadro[]> {
  // Busca tudo de uma vez (uma consulta por tabela), só as colunas necessárias e SEM valores
  const [veiculos, clientes, mecanicos, ordens] = await Promise.all([
    porIds<{ id: number; placa: string; marca: string; modelo: string; tipo: TipoVeiculo }>(
      'veiculos', cartoes.map((c) => c.veiculoId), 'id, placa, marca, modelo, tipo'),
    porIds<{ id: number; nome: string }>('clientes', cartoes.map((c) => c.clienteId), 'id, nome'),
    porIds<{ id: number; nome: string }>('usuarios', cartoes.map((c) => c.mecanicoId), 'id, nome'),
    porIds<{ id: number; trabalhandoDesde: number | null; tempoTrabalhadoMs: number }>(
      'ordens', cartoes.map((c) => c.osId), 'id, trabalhandoDesde, tempoTrabalhadoMs'),
  ])
  return cartoes.map((c) => {
    const v = veiculos.get(c.veiculoId)
    const os = c.osId ? ordens.get(c.osId) : undefined
    return {
      id: c.id!,
      etapa: c.etapa,
      etapaDesde: c.etapaDesde,
      criadoEm: c.criadoEm,
      codigo: c.codigo,
      placa: v?.placa ?? '?',
      marca: v?.marca ?? '',
      modelo: v?.modelo ?? '',
      tipo: v?.tipo ?? 'carro',
      cliente: clientes.get(c.clienteId)?.nome ?? '',
      mecanicoId: c.mecanicoId,
      mecanico: mecanicos.get(c.mecanicoId)?.nome ?? '',
      trabalhando: !!os?.trabalhandoDesde,
      tempoTrabalhadoMs: os?.tempoTrabalhadoMs ?? 0,
      orcamento: c.orcamento ?? undefined,
      osId: c.osId ?? undefined,
    }
  })
}

/** Total em dinheiro de cada cartão: SÓ para financeiro e gerência */
export async function listarTotaisDosCartoes(): Promise<Record<number, number>> {
  const cartoes = await q<{ id: number; osId: number }[]>(
    supabase.from('cartoes').select('id, osId').not('osId', 'is', null).neq('etapa', 'entregue'),
  )
  const totaisPorOS = await calcularTotaisDasOS(cartoes.map((c) => c.osId))
  const totais: Record<number, number> = {}
  for (const c of cartoes) totais[c.id] = totaisPorOS.get(c.osId) ?? 0
  return totais
}
