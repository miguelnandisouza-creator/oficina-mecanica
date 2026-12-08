// Catálogo de serviços (troca de óleo, alinhamento, etc.)
import { registrarHistorico } from './historico'
import { porId, q, supabase } from './supabase'
import type { ServicoCatalogo } from './tipos'

/** Versão COMPLETA, com preço (financeiro e gerência) */
export async function listarServicosCatalogo(): Promise<ServicoCatalogo[]> {
  return q(supabase.from('catalogo').select('*').order('nome'))
}

/** Versão para o MECÂNICO: sem preço (a coluna de preço nem é pedida ao banco) */
export async function listarServicosParaMecanico(): Promise<{ id: number; nome: string; tempoEstimadoMin: number }[]> {
  return q(supabase.from('catalogo').select('id, nome, tempoEstimadoMin').order('nome'))
}

export async function salvarServicoCatalogo(s: ServicoCatalogo) {
  if (!s.nome.trim()) throw new Error('Informe o nome do serviço.')
  const dados = { nome: s.nome.trim(), tempoEstimadoMin: s.tempoEstimadoMin, preco: s.preco }
  if (s.id) await q(supabase.from('catalogo').update(dados).eq('id', s.id))
  else await q(supabase.from('catalogo').insert(dados))
  await registrarHistorico(s.id ? 'Alterou serviço do catálogo' : 'Criou serviço no catálogo', s.nome)
}

export async function excluirServicoCatalogo(id: number) {
  const s = await porId<ServicoCatalogo>('catalogo', id, 'nome')
  await q(supabase.from('catalogo').delete().eq('id', id))
  await registrarHistorico('Excluiu serviço do catálogo', s?.nome ?? '')
}
