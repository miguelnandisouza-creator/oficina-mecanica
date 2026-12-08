// =====================================================================
// QUADRO KANBAN: etapas, cartões e a "regra de negócio" de movimentação
// =====================================================================
import { db } from './db'
import { registrarHistorico } from './historico'
import { calcularTotalDaOS } from './ordens'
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
  const v = await db.veiculos.get(cartao.veiculoId)
  return v?.placa ?? '?'
}

/** Cria a OS do cartão, se ainda não existir */
export async function garantirOS(cartao: Cartao): Promise<OrdemServico> {
  if (cartao.osId) {
    const existente = await db.ordens.get(cartao.osId)
    if (existente) return existente
  }
  const ultima = await db.ordens.orderBy('numero').last()
  const os: OrdemServico = {
    numero: (ultima?.numero ?? 1000) + 1,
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
  }
  os.id = await db.ordens.add(os)
  cartao.osId = os.id
  await db.cartoes.update(cartao.id!, { osId: os.id })
  await registrarHistorico('Criou OS (automático)', `OS nº ${os.numero}, veículo ${await placaDoCartao(cartao)}`)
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
  let os = cartao.osId ? await db.ordens.get(cartao.osId) : undefined
  if (nova === 'em_servico' && !os) os = await garantirOS(cartao)

  if (os) {
    const mud: Partial<OrdemServico> = {}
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
      mud.finalizadaEm = undefined
    }
    if (Object.keys(mud).length) await db.ordens.update(os.id!, mud)
  }

  if (cartao.etapa !== nova) {
    await db.cartoes.update(cartao.id!, {
      etapa: nova,
      etapaDesde: agora,
      historicoEtapas: [...cartao.historicoEtapas, { etapa: nova, em: agora }],
      ...(nova === 'entregue' ? { entregueEm: agora } : {}),
    })
  }
}

const TABELAS_MOVIMENTO = () => [db.cartoes, db.ordens, db.historico, db.veiculos, db.fichas]

// ---------------------------------------------------------------------
// Funções públicas (usadas pelas telas)
// ---------------------------------------------------------------------

/** Executa um botão de ação de um cartão (Iniciar serviço, Pausar, Finalizar...) */
export async function executarAcao(cartaoId: number, acao: Acao) {
  await db.transaction('rw', TABELAS_MOVIMENTO(), async () => {
    const cartao = await db.cartoes.get(cartaoId)
    if (!cartao) throw new Error('Cartão não encontrado.')
    const os = cartao.osId ? await db.ordens.get(cartao.osId) : undefined
    const placa = await placaDoCartao(cartao)

    switch (acao) {
      case 'iniciar_diagnostico':
        await mudarEtapa(cartao, 'diagnostico')
        break
      case 'enviar_orcamento':
        await garantirOS(cartao)
        await db.cartoes.update(cartaoId, { orcamento: 'pendente' })
        await mudarEtapa(cartao, 'aguardando_aprovacao')
        break
      case 'iniciar_servico':
        if (cartao.orcamento === 'pendente') await db.cartoes.update(cartaoId, { orcamento: 'aprovado' })
        await mudarEtapa(cartao, 'em_servico', true)
        break
      case 'pausar':
        if (os?.trabalhandoDesde) {
          await db.ordens.update(os.id!, {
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
  })
}

/** Movimento manual (arrastar e soltar), permitido só para a gerência */
export async function moverCartao(cartaoId: number, novaEtapa: Etapa) {
  await db.transaction('rw', TABELAS_MOVIMENTO(), async () => {
    const cartao = await db.cartoes.get(cartaoId)
    if (!cartao || cartao.etapa === novaEtapa) return
    await mudarEtapa(cartao, novaEtapa)
    await registrarHistorico(
      'Moveu cartão manualmente',
      `${await placaDoCartao(cartao)}: ${NOME_ETAPA[cartao.etapa]} → ${NOME_ETAPA[novaEtapa]}`,
    )
  })
}

/** Resposta do cliente ao orçamento (pela área pública) */
export async function aplicarRespostaOrcamento(cartaoId: number, aprovado: boolean) {
  await db.transaction('rw', TABELAS_MOVIMENTO(), async () => {
    const cartao = await db.cartoes.get(cartaoId)
    if (!cartao || cartao.etapa !== 'aguardando_aprovacao') throw new Error('Este orçamento não está mais aguardando resposta.')
    const situacao: SituacaoOrcamento = aprovado ? 'aprovado' : 'recusado'
    await db.cartoes.update(cartaoId, { orcamento: situacao })
    // Aprovado: vai para "Em serviço" (o mecânico liga o cronômetro quando começar).
    // Recusado: o veículo fica liberado para retirada.
    await mudarEtapa(cartao, aprovado ? 'em_servico' : 'pronto')
    await registrarHistorico(
      aprovado ? 'Cliente aprovou o orçamento' : 'Cliente recusou o orçamento',
      `Veículo ${await placaDoCartao(cartao)}`,
      'Cliente (link de acompanhamento)',
    )
  })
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

/**
 * Lista os cartões do quadro. Os "Entregues" aparecem só por alguns dias,
 * para a coluna não ficar enorme.
 */
export async function listarCartoesQuadro(diasEntregues = 3): Promise<CartaoQuadro[]> {
  const corte = Date.now() - diasEntregues * 24 * 60 * 60 * 1000
  const cartoes = await db.cartoes
    .filter((c) => c.etapa !== 'entregue' || (c.entregueEm ?? 0) >= corte)
    .toArray()
  return montarCartoesQuadro(cartoes)
}

/** Veículos que estão com um mecânico (não entregues) */
export async function listarMeusVeiculos(mecanicoId: number | null): Promise<CartaoQuadro[]> {
  const cartoes = await db.cartoes
    .filter((c) => c.etapa !== 'entregue' && (mecanicoId === null || c.mecanicoId === mecanicoId))
    .toArray()
  const lista = await montarCartoesQuadro(cartoes)
  // Os que estão sendo trabalhados agora primeiro; depois por etapa
  return lista.sort((a, b) =>
    Number(b.trabalhando) - Number(a.trabalhando) ||
    ORDEM_ETAPAS.indexOf(a.etapa) - ORDEM_ETAPAS.indexOf(b.etapa) ||
    a.etapaDesde - b.etapaDesde)
}

async function montarCartoesQuadro(cartoes: Cartao[]): Promise<CartaoQuadro[]> {
  const veiculos = await db.veiculos.bulkGet(cartoes.map((c) => c.veiculoId))
  const clientes = await db.clientes.bulkGet(cartoes.map((c) => c.clienteId))
  const mecanicos = await db.usuarios.bulkGet(cartoes.map((c) => c.mecanicoId))
  const ordens = await db.ordens.bulkGet(cartoes.map((c) => c.osId ?? -1))
  return cartoes.map((c, i) => ({
    id: c.id!,
    etapa: c.etapa,
    etapaDesde: c.etapaDesde,
    criadoEm: c.criadoEm,
    codigo: c.codigo,
    placa: veiculos[i]?.placa ?? '?',
    marca: veiculos[i]?.marca ?? '',
    modelo: veiculos[i]?.modelo ?? '',
    tipo: veiculos[i]?.tipo ?? 'carro',
    cliente: clientes[i]?.nome ?? '',
    mecanicoId: c.mecanicoId,
    mecanico: mecanicos[i]?.nome ?? '',
    trabalhando: !!ordens[i]?.trabalhandoDesde,
    tempoTrabalhadoMs: ordens[i]?.tempoTrabalhadoMs ?? 0,
    orcamento: c.orcamento,
    osId: c.osId,
  }))
}

/** Total em dinheiro de cada cartão: SÓ para financeiro e gerência */
export async function listarTotaisDosCartoes(): Promise<Record<number, number>> {
  const cartoes = await db.cartoes.filter((c) => !!c.osId && c.etapa !== 'entregue').toArray()
  const totais: Record<number, number> = {}
  for (const c of cartoes) totais[c.id!] = await calcularTotalDaOS(c.osId!)
  return totais
}
