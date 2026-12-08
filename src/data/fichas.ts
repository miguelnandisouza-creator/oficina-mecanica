// Ficha técnica de entrada: ao salvar, cria automaticamente o cartão no Kanban
import { registrarHistorico } from './historico'
import { gerarCodigo } from './kanban'
import { q, supabase } from './supabase'
import { normalizarPlaca } from './veiculos'
import type { Avaria, Checklist, TipoVeiculo } from './tipos'

export interface NovaFicha {
  cliente: { nome: string; telefone: string }
  veiculo: { placa: string; tipo: TipoVeiculo; marca: string; modelo: string; ano: string; cor: string; km: number }
  mecanicoId: number
  criadaPor: number
  combustivel: number
  checklist: Checklist
  objetos: string
  reclamacao: string
  avarias: Avaria[]
  fotos: string[]
  assinatura: string | null
}

/** Insere uma linha e devolve o id criado */
async function inserir(tabela: string, dados: object): Promise<number> {
  const linha = await q<{ id: number }>(supabase.from(tabela).insert(dados).select('id').single())
  return linha.id
}

/** Salva a ficha e devolve o id do cartão criado no quadro */
export async function criarFicha(dados: NovaFicha): Promise<number> {
  const placa = normalizarPlaca(dados.veiculo.placa)
  if (placa.length < 7) throw new Error('Placa inválida.')
  if (!dados.cliente.nome.trim()) throw new Error('Informe o nome do cliente.')
  if (!dados.reclamacao.trim()) throw new Error('Descreva a reclamação do cliente.')

  // Impede abrir duas fichas para o mesmo veículo que ainda está na oficina
  const veiculoExistente = await q<{ id: number; clienteId: number } | null>(
    supabase.from('veiculos').select('id, clienteId').eq('placa', placa).maybeSingle(),
  )
  if (veiculoExistente) {
    const abertos = await q<{ id: number }[]>(
      supabase.from('cartoes').select('id').eq('veiculoId', veiculoExistente.id).neq('etapa', 'entregue').limit(1),
    )
    if (abertos.length) throw new Error('Este veículo já está na oficina (ainda não foi entregue).')
  }

  // 1) Cliente: reaproveita o dono do veículo, ou procura pelo telefone, ou cria
  let clienteId = veiculoExistente?.clienteId
  const telefone = dados.cliente.telefone.trim()
  if (!clienteId && telefone) {
    const achados = await q<{ id: number }[]>(supabase.from('clientes').select('id').eq('telefone', telefone).limit(1))
    clienteId = achados[0]?.id
  }
  const cliente = { nome: dados.cliente.nome.trim(), telefone }
  if (clienteId) await q(supabase.from('clientes').update(cliente).eq('id', clienteId))
  else clienteId = await inserir('clientes', cliente)

  // 2) Veículo: atualiza (km, cor...) ou cria
  const veiculo = { ...dados.veiculo, placa, clienteId }
  let veiculoId = veiculoExistente?.id
  if (veiculoId) await q(supabase.from('veiculos').update(veiculo).eq('id', veiculoId))
  else veiculoId = await inserir('veiculos', veiculo)

  // 3) Ficha
  const agora = Date.now()
  const fichaId = await inserir('fichas', {
    veiculoId, clienteId, mecanicoId: dados.mecanicoId, criadaEm: agora, criadaPor: dados.criadaPor,
    km: dados.veiculo.km, combustivel: dados.combustivel, checklist: dados.checklist,
    objetos: dados.objetos, reclamacao: dados.reclamacao, avarias: dados.avarias,
    fotos: dados.fotos, assinatura: dados.assinatura,
  })

  // 4) Cartão no Kanban, coluna "Entrada" (tenta outro código se, por azar, repetir)
  let cartaoId = 0
  for (let tentativa = 0; !cartaoId; tentativa++) {
    try {
      cartaoId = await inserir('cartoes', {
        fichaId, veiculoId, clienteId, mecanicoId: dados.mecanicoId,
        etapa: 'entrada', etapaDesde: agora, criadoEm: agora, codigo: gerarCodigo(),
        historicoEtapas: [{ etapa: 'entrada', em: agora }],
      })
    } catch (e) {
      if (tentativa >= 4 || !/já existe/i.test((e as Error).message)) throw e
    }
  }

  await registrarHistorico('Criou ficha de entrada', `${placa}: ${dados.veiculo.marca} ${dados.veiculo.modelo}`)
  return cartaoId
}
