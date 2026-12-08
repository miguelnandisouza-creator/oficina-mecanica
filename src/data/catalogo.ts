// Catálogo de serviços (troca de óleo, alinhamento, etc.)
import { db } from './db'
import { registrarHistorico } from './historico'
import type { ServicoCatalogo } from './tipos'

/** Versão COMPLETA, com preço (financeiro e gerência) */
export async function listarServicosCatalogo(): Promise<ServicoCatalogo[]> {
  return db.catalogo.orderBy('nome').toArray()
}

/** Versão para o MECÂNICO: sem preço */
export async function listarServicosParaMecanico(): Promise<{ id: number; nome: string; tempoEstimadoMin: number }[]> {
  const lista = await db.catalogo.orderBy('nome').toArray()
  return lista.map((s) => ({ id: s.id!, nome: s.nome, tempoEstimadoMin: s.tempoEstimadoMin }))
}

export async function salvarServicoCatalogo(s: ServicoCatalogo) {
  if (!s.nome.trim()) throw new Error('Informe o nome do serviço.')
  await db.catalogo.put({ ...s, nome: s.nome.trim() })
  await registrarHistorico(s.id ? 'Alterou serviço do catálogo' : 'Criou serviço no catálogo', s.nome)
}

export async function excluirServicoCatalogo(id: number) {
  const s = await db.catalogo.get(id)
  await db.catalogo.delete(id)
  await registrarHistorico('Excluiu serviço do catálogo', s?.nome ?? '')
}
