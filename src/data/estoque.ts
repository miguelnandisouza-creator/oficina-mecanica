// Peças e estoque
import { registrarHistorico } from './historico'
import { porId, q, supabase } from './supabase'
import type { Peca } from './tipos'

/** Versão COMPLETA, com custo e preço de venda (gerência) */
export async function listarPecas(): Promise<Peca[]> {
  return q(supabase.from('pecas').select('*').order('nome'))
}

/** Versão para o MECÂNICO: só nome e quantidade, sem nenhum valor */
export async function listarPecasParaMecanico(): Promise<{ id: number; nome: string; quantidade: number }[]> {
  return q(supabase.from('pecas').select('id, nome, quantidade').order('nome'))
}

/** Peças que estão abaixo (ou no limite) do estoque mínimo */
export async function listarPecasEstoqueBaixo(): Promise<{ id: number; nome: string; quantidade: number; minimo: number }[]> {
  const lista = await q<{ id: number; nome: string; quantidade: number; minimo: number }[]>(
    supabase.from('pecas').select('id, nome, quantidade, minimo').order('nome'),
  )
  return lista.filter((p) => p.quantidade <= p.minimo)
}

export async function salvarPeca(p: Peca) {
  if (!p.nome.trim()) throw new Error('Informe o nome da peça.')
  const dados = { nome: p.nome.trim(), quantidade: p.quantidade, minimo: p.minimo, custo: p.custo, venda: p.venda }
  if (p.id) await q(supabase.from('pecas').update(dados).eq('id', p.id))
  else await q(supabase.from('pecas').insert(dados))
  await registrarHistorico(p.id ? 'Alterou peça' : 'Cadastrou peça', `${p.nome} (estoque: ${p.quantidade})`)
}

export async function excluirPeca(id: number) {
  const p = await porId<Peca>('pecas', id, 'nome')
  await q(supabase.from('pecas').delete().eq('id', id))
  await registrarHistorico('Excluiu peça', p?.nome ?? '')
}

/** Soma (ou subtrai, com número negativo) no estoque, de forma segura no servidor */
export async function ajustarEstoque(pecaId: number, delta: number) {
  await q(supabase.rpc('ajustar_estoque', { p_peca: pecaId, p_delta: delta }))
}
