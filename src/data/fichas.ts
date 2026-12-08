// Ficha técnica de entrada: ao salvar, cria automaticamente o cartão no Kanban
import { db } from './db'
import { registrarHistorico } from './historico'
import { gerarCodigo } from './kanban'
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

/** Salva a ficha e devolve o id do cartão criado no quadro */
export async function criarFicha(dados: NovaFicha): Promise<number> {
  const placa = normalizarPlaca(dados.veiculo.placa)
  if (placa.length < 7) throw new Error('Placa inválida.')
  if (!dados.cliente.nome.trim()) throw new Error('Informe o nome do cliente.')
  if (!dados.reclamacao.trim()) throw new Error('Descreva a reclamação do cliente.')

  return db.transaction('rw', [db.clientes, db.veiculos, db.fichas, db.cartoes, db.historico], async () => {
    // Impede abrir duas fichas para o mesmo veículo que ainda está na oficina
    const veiculoExistente = await db.veiculos.where('placa').equals(placa).first()
    if (veiculoExistente) {
      const aberto = await db.cartoes.where('veiculoId').equals(veiculoExistente.id!)
        .filter((c) => c.etapa !== 'entregue').first()
      if (aberto) throw new Error('Este veículo já está na oficina (ainda não foi entregue).')
    }

    // 1) Cliente: reaproveita o dono do veículo, ou procura pelo telefone, ou cria
    let clienteId = veiculoExistente?.clienteId
    if (!clienteId && dados.cliente.telefone.trim()) {
      clienteId = (await db.clientes.where('telefone').equals(dados.cliente.telefone.trim()).first())?.id
    }
    const cliente = { nome: dados.cliente.nome.trim(), telefone: dados.cliente.telefone.trim() }
    if (clienteId) await db.clientes.update(clienteId, cliente)
    else clienteId = (await db.clientes.add(cliente)) as number

    // 2) Veículo: atualiza (km, cor...) ou cria
    const veiculo = { ...dados.veiculo, placa, clienteId }
    let veiculoId = veiculoExistente?.id
    if (veiculoId) await db.veiculos.update(veiculoId, veiculo)
    else veiculoId = (await db.veiculos.add(veiculo)) as number

    // 3) Ficha
    const agora = Date.now()
    const fichaId = (await db.fichas.add({
      veiculoId, clienteId, mecanicoId: dados.mecanicoId, criadaEm: agora, criadaPor: dados.criadaPor,
      km: dados.veiculo.km, combustivel: dados.combustivel, checklist: dados.checklist,
      objetos: dados.objetos, reclamacao: dados.reclamacao, avarias: dados.avarias,
      fotos: dados.fotos, assinatura: dados.assinatura,
    })) as number

    // 4) Cartão no Kanban, coluna "Entrada"
    let codigo = gerarCodigo()
    while (await db.cartoes.where('codigo').equals(codigo).first()) codigo = gerarCodigo()
    const cartaoId = (await db.cartoes.add({
      fichaId, veiculoId, clienteId, mecanicoId: dados.mecanicoId,
      etapa: 'entrada', etapaDesde: agora, criadoEm: agora, codigo,
      historicoEtapas: [{ etapa: 'entrada', em: agora }],
    })) as number

    await registrarHistorico('Criou ficha de entrada', `${placa}: ${dados.veiculo.marca} ${dados.veiculo.modelo}`)
    return cartaoId
  })
}
