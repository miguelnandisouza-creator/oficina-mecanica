// Histórico de alterações: quem fez o quê e quando.
import { notificarMudanca } from './reativo'
import { q, supabase } from './supabase'
import type { RegistroHistorico, UsuarioLogado } from './tipos'

// Guardamos aqui quem está logado, para que as funções saibam
// em nome de quem registrar cada ação (definido pelo login).
let usuarioAtual: UsuarioLogado | null = null

export function definirUsuarioAtual(u: UsuarioLogado | null) {
  usuarioAtual = u
}

/**
 * Registra uma ação no histórico. `quem` permite forçar um autor (ex.: "Cliente").
 * Também avisa as telas que algo mudou (quase toda alteração passa por aqui).
 */
export async function registrarHistorico(acao: string, detalhe: string, quem?: string) {
  await q(supabase.from('historico').insert({
    em: Date.now(),
    usuarioId: quem ? null : usuarioAtual?.id ?? null,
    usuarioNome: quem ?? usuarioAtual?.nome ?? 'Sistema',
    acao,
    detalhe,
  }))
  notificarMudanca()
}

export async function listarHistorico(limite = 300): Promise<RegistroHistorico[]> {
  return q(supabase.from('historico').select('*').order('em', { ascending: false }).order('id', { ascending: false }).limit(limite))
}
