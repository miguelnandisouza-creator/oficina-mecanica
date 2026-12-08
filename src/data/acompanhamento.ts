// Área pública do cliente (sem login), acessada pelo código do link
import { db } from './db'
import { aplicarRespostaOrcamento } from './kanban'
import { calcularTotais, type Totais } from './ordens'
import { obterOficina } from './oficina'
import type { Etapa, SituacaoOrcamento } from './tipos'

export interface DadosAcompanhamento {
  codigo: string
  etapa: Etapa
  historicoEtapas: { etapa: Etapa; em: number }[]
  primeiroNome: string
  telefoneCliente: string
  veiculo: { placa: string; marca: string; modelo: string; cor: string }
  oficina: { nome: string; telefone: string; endereco: string; logo: string | null }
  situacaoOrcamento?: SituacaoOrcamento
  orcamento: {
    servicos: { descricao: string; preco: number }[]
    pecas: { nome: string; quantidade: number; precoUnitario: number }[]
    totais: Totais
  } | null
}

export async function obterAcompanhamento(codigo: string): Promise<DadosAcompanhamento | null> {
  const cartao = await db.cartoes.where('codigo').equals(codigo.toUpperCase()).first()
  if (!cartao) return null
  const [veiculo, cliente, oficina] = await Promise.all([
    db.veiculos.get(cartao.veiculoId),
    db.clientes.get(cartao.clienteId),
    obterOficina(),
  ])
  const os = cartao.osId ? await db.ordens.get(cartao.osId) : undefined

  // O orçamento só é mostrado depois que a oficina o enviou
  let orcamento: DadosAcompanhamento['orcamento'] = null
  if (os && cartao.orcamento) {
    const servicos = await db.itensServico.where('osId').equals(os.id!).toArray()
    const pecas = await db.itensPeca.where('osId').equals(os.id!).toArray()
    orcamento = {
      servicos: servicos.map((s) => ({ descricao: s.descricao, preco: s.preco })),
      pecas: pecas.map((p) => ({ nome: p.nome, quantidade: p.quantidade, precoUnitario: p.precoUnitario })),
      totais: calcularTotais(servicos, pecas, os.maoDeObra, os.desconto),
    }
  }

  return {
    codigo: cartao.codigo,
    etapa: cartao.etapa,
    historicoEtapas: cartao.historicoEtapas,
    primeiroNome: (cliente?.nome ?? '').split(' ')[0],
    telefoneCliente: cliente?.telefone ?? '',
    veiculo: {
      placa: veiculo?.placa ?? '', marca: veiculo?.marca ?? '',
      modelo: veiculo?.modelo ?? '', cor: veiculo?.cor ?? '',
    },
    oficina: { nome: oficina.nome, telefone: oficina.telefone, endereco: oficina.endereco, logo: oficina.logo },
    situacaoOrcamento: cartao.orcamento,
    orcamento,
  }
}

/** Cliente aprova ou recusa o orçamento pelo link */
export async function responderOrcamento(codigo: string, aprovado: boolean) {
  const cartao = await db.cartoes.where('codigo').equals(codigo.toUpperCase()).first()
  if (!cartao) throw new Error('Link inválido.')
  await aplicarRespostaOrcamento(cartao.id!, aprovado)
}

/** Monta o link público de acompanhamento */
export function linkAcompanhamento(codigo: string) {
  return `${window.location.origin}/acompanhar/${codigo}`
}

/** Link do WhatsApp com mensagem pronta */
export function linkWhatsApp(telefone: string, mensagem: string) {
  let numero = telefone.replace(/\D/g, '')
  if (numero && !numero.startsWith('55')) numero = '55' + numero
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
}
