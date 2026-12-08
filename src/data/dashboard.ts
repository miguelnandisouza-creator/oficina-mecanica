// Números e gráficos do dashboard da gerência
import { q, supabase, todos } from './supabase'
import { LIMITE_PARADO_MS, NOME_ETAPA, ORDEM_ETAPAS } from './kanban'
import { calcularTotais } from './ordens'
import type { Cartao, Etapa, ItemPeca, ItemServico, OrdemServico, Peca, Usuario, Veiculo } from './tipos'

const DIA = 24 * 60 * 60 * 1000

export interface DadosDashboard {
  porEtapa: { etapa: Etapa; nome: string; quantidade: number }[]
  entradasHoje: number
  osAbertas: number
  finalizadosHoje: number
  faturamentoDia: number
  faturamentoMes: number
  ticketMedio: number
  faturamento30: { dia: string; valor: number }[]
  servicosMaisRealizados: { nome: string; quantidade: number }[]
  produtividade: { mecanico: string; servicos: number; horas: number }[]
  tempoMedioPermanenciaMs: number
  parados: { cartaoId: number; placa: string; modelo: string; etapa: string; desde: number }[]
  estoqueBaixo: { nome: string; quantidade: number; minimo: number }[]
}

export async function obterDashboard(): Promise<DadosDashboard> {
  const agora = Date.now()
  const hoje = new Date()
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime()
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).getTime()
  const inicio30 = inicioHoje - 29 * DIA

  // Busca só as colunas necessárias (sem fotos), em blocos de 1000 linhas
  const [cartoes, ordens, servicos, pecasUsadas, usuarios, estoque, veiculos] = await Promise.all([
    todos<Cartao>((de, ate) => supabase.from('cartoes')
      .select('id, veiculoId, mecanicoId, etapa, etapaDesde, criadoEm, entregueEm').order('id').range(de, ate)),
    todos<OrdemServico>((de, ate) => supabase.from('ordens')
      .select('id, cartaoId, status, criadaEm, finalizadaEm, pagaEm, maoDeObra, desconto, tempoTrabalhadoMs, trabalhandoDesde')
      .order('id').range(de, ate)),
    todos<ItemServico>((de, ate) => supabase.from('itens_servico')
      .select('id, osId, descricao, preco, mecanicoId, criadoEm').order('id').range(de, ate)),
    todos<ItemPeca>((de, ate) => supabase.from('itens_peca').select('id, osId, quantidade, precoUnitario').order('id').range(de, ate)),
    q<Usuario[]>(supabase.from('usuarios').select('id, nome, perfil')),
    q<Peca[]>(supabase.from('pecas').select('nome, quantidade, minimo')),
    todos<Veiculo>((de, ate) => supabase.from('veiculos').select('id, placa, modelo').order('id').range(de, ate)),
  ])

  // Total de cada OS
  const totalPorOS = new Map<number, number>()
  for (const os of ordens) {
    totalPorOS.set(os.id!, calcularTotais(
      servicos.filter((s) => s.osId === os.id),
      pecasUsadas.filter((p) => p.osId === os.id),
      os.maoDeObra, os.desconto,
    ).total)
  }

  // Veículos no pátio por etapa (sem os entregues)
  const porEtapa = ORDEM_ETAPAS.filter((e) => e !== 'entregue').map((e) => ({
    etapa: e, nome: NOME_ETAPA[e], quantidade: cartoes.filter((c) => c.etapa === e).length,
  }))

  const pagas = ordens.filter((o) => o.status === 'paga' && o.pagaEm)
  const somar = (lista: typeof pagas) => lista.reduce((s, o) => s + (totalPorOS.get(o.id!) ?? 0), 0)
  const pagasMes = pagas.filter((o) => o.pagaEm! >= inicioMes)
  const faturamentoMes = somar(pagasMes)

  // Faturamento dia a dia nos últimos 30 dias
  const faturamento30 = Array.from({ length: 30 }, (_, i) => {
    const ini = inicio30 + i * DIA
    const d = new Date(ini)
    return {
      dia: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      valor: somar(pagas.filter((o) => o.pagaEm! >= ini && o.pagaEm! < ini + DIA)),
    }
  })

  // Serviços mais realizados (últimos 30 dias)
  const contagem = new Map<string, number>()
  for (const s of servicos.filter((s) => s.criadoEm >= inicio30)) {
    contagem.set(s.descricao, (contagem.get(s.descricao) ?? 0) + 1)
  }
  const servicosMaisRealizados = [...contagem.entries()]
    .map(([nome, quantidade]) => ({ nome, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 8)

  // Produtividade por mecânico (últimos 30 dias)
  const cartaoPorId = new Map(cartoes.map((c) => [c.id!, c]))
  const ordensPorId = new Map(ordens.map((o) => [o.id!, o]))
  const produtividade = usuarios.filter((u) => u.perfil === 'mecanico').map((u) => {
    const qtdServicos = servicos.filter((s) => {
      const os = ordensPorId.get(s.osId)
      return s.mecanicoId === u.id && (os?.finalizadaEm ?? 0) >= inicio30
    }).length
    const ms = ordens
      .filter((o) => cartaoPorId.get(o.cartaoId)?.mecanicoId === u.id && o.criadaEm >= inicio30)
      .reduce((s, o) => s + o.tempoTrabalhadoMs + (o.trabalhandoDesde ? agora - o.trabalhandoDesde : 0), 0)
    return { mecanico: u.nome, servicos: qtdServicos, horas: Math.round((ms / 3_600_000) * 10) / 10 }
  })

  // Tempo médio de permanência (entrada → entrega), últimos 30 dias
  const entregues = cartoes.filter((c) => c.entregueEm && c.entregueEm >= inicio30)
  const tempoMedioPermanenciaMs = entregues.length
    ? entregues.reduce((s, c) => s + (c.entregueEm! - c.criadoEm), 0) / entregues.length
    : 0

  // Alertas de gargalo
  const veiculoPorId = new Map(veiculos.map((v) => [v.id!, v]))
  const parados = cartoes
    .filter((c) => c.etapa !== 'entregue' && agora - c.etapaDesde > LIMITE_PARADO_MS)
    .sort((a, b) => a.etapaDesde - b.etapaDesde)
    .map((c) => ({
      cartaoId: c.id!,
      placa: veiculoPorId.get(c.veiculoId)?.placa ?? '?',
      modelo: veiculoPorId.get(c.veiculoId)?.modelo ?? '',
      etapa: NOME_ETAPA[c.etapa],
      desde: c.etapaDesde,
    }))
  const estoqueBaixo = estoque
    .filter((p) => p.quantidade <= p.minimo)
    .map((p) => ({ nome: p.nome, quantidade: p.quantidade, minimo: p.minimo }))

  return {
    porEtapa,
    entradasHoje: cartoes.filter((c) => c.criadoEm >= inicioHoje).length,
    osAbertas: ordens.filter((o) => o.status !== 'paga').length,
    finalizadosHoje: ordens.filter((o) => (o.finalizadaEm ?? 0) >= inicioHoje).length,
    faturamentoDia: somar(pagas.filter((o) => o.pagaEm! >= inicioHoje)),
    faturamentoMes,
    ticketMedio: pagasMes.length ? faturamentoMes / pagasMes.length : 0,
    faturamento30,
    servicosMaisRealizados,
    produtividade,
    tempoMedioPermanenciaMs,
    parados,
    estoqueBaixo,
  }
}
