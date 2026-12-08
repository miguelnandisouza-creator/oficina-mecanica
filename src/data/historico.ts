// Histórico de alterações: quem fez o quê e quando.
import { db } from './db'
import type { UsuarioLogado } from './tipos'

// Guardamos aqui quem está logado, para que as funções saibam
// em nome de quem registrar cada ação (definido pelo login).
let usuarioAtual: UsuarioLogado | null = null

export function definirUsuarioAtual(u: UsuarioLogado | null) {
  usuarioAtual = u
}

/** Registra uma ação no histórico. `quem` permite forçar um autor (ex.: "Cliente"). */
export async function registrarHistorico(acao: string, detalhe: string, quem?: string) {
  await db.historico.add({
    em: Date.now(),
    usuarioId: quem ? null : usuarioAtual?.id ?? null,
    usuarioNome: quem ?? usuarioAtual?.nome ?? 'Sistema',
    acao,
    detalhe,
  })
}

export async function listarHistorico(limite = 300) {
  return db.historico.orderBy('em').reverse().limit(limite).toArray()
}
