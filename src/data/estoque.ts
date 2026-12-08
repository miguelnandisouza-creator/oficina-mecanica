// Peças e estoque
import { db } from './db'
import { registrarHistorico } from './historico'
import type { Peca } from './tipos'

/** Versão COMPLETA, com custo e preço de venda (gerência) */
export async function listarPecas(): Promise<Peca[]> {
  return db.pecas.orderBy('nome').toArray()
}

/** Versão para o MECÂNICO: só nome e quantidade, sem nenhum valor */
export async function listarPecasParaMecanico(): Promise<{ id: number; nome: string; quantidade: number }[]> {
  const lista = await db.pecas.orderBy('nome').toArray()
  return lista.map((p) => ({ id: p.id!, nome: p.nome, quantidade: p.quantidade }))
}

/** Peças que estão abaixo (ou no limite) do estoque mínimo */
export async function listarPecasEstoqueBaixo(): Promise<{ id: number; nome: string; quantidade: number; minimo: number }[]> {
  const lista = await db.pecas.toArray()
  return lista
    .filter((p) => p.quantidade <= p.minimo)
    .map((p) => ({ id: p.id!, nome: p.nome, quantidade: p.quantidade, minimo: p.minimo }))
}

export async function salvarPeca(p: Peca) {
  if (!p.nome.trim()) throw new Error('Informe o nome da peça.')
  await db.pecas.put({ ...p, nome: p.nome.trim() })
  await registrarHistorico(p.id ? 'Alterou peça' : 'Cadastrou peça', `${p.nome} (estoque: ${p.quantidade})`)
}

export async function excluirPeca(id: number) {
  const p = await db.pecas.get(id)
  await db.pecas.delete(id)
  await registrarHistorico('Excluiu peça', p?.nome ?? '')
}
