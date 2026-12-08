// Área pública do cliente (sem login), acessada pelo código do link.
// Visitantes não podem ler as tabelas: tudo passa por duas funções do banco
// (obter_acompanhamento e responder_orcamento) que só funcionam com o código certo.
import { notificarMudanca } from './reativo'
import { calcularTotais, type Totais } from './ordens'
import { q, supabase } from './supabase'
import type { Etapa, SituacaoOrcamento } from './tipos'

export interface DadosAcompanhamento {
  codigo: string
  etapa: Etapa
  historicoEtapas: { etapa: Etapa; em: number }[]
  primeiroNome: string
  veiculo: { placa: string; marca: string; modelo: string; cor: string }
  oficina: { nome: string; telefone: string; endereco: string; logo: string | null }
  situacaoOrcamento?: SituacaoOrcamento
  orcamento: {
    servicos: { descricao: string; preco: number }[]
    pecas: { nome: string; quantidade: number; precoUnitario: number }[]
    totais: Totais
  } | null
}

interface RespostaBanco extends Omit<DadosAcompanhamento, 'orcamento' | 'situacaoOrcamento'> {
  situacaoOrcamento: SituacaoOrcamento | null
  orcamento: {
    maoDeObra: number
    desconto: number
    servicos: { descricao: string; preco: number }[]
    pecas: { nome: string; quantidade: number; precoUnitario: number }[]
  } | null
}

export async function obterAcompanhamento(codigo: string): Promise<DadosAcompanhamento | null> {
  const d = await q<RespostaBanco | null>(supabase.rpc('obter_acompanhamento', { p_codigo: codigo.toUpperCase() }))
  if (!d) return null
  return {
    ...d,
    historicoEtapas: d.historicoEtapas ?? [],
    situacaoOrcamento: d.situacaoOrcamento ?? undefined,
    orcamento: d.orcamento
      ? {
          servicos: d.orcamento.servicos,
          pecas: d.orcamento.pecas,
          totais: calcularTotais(d.orcamento.servicos, d.orcamento.pecas, d.orcamento.maoDeObra, d.orcamento.desconto),
        }
      : null,
  }
}

/** Cliente aprova ou recusa o orçamento pelo link */
export async function responderOrcamento(codigo: string, aprovado: boolean) {
  await q(supabase.rpc('responder_orcamento', { p_codigo: codigo.toUpperCase(), p_aprovar: aprovado }))
  notificarMudanca()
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
