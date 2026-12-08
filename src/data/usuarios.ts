// Usuários e login (o login de verdade é feito pelo Supabase Auth)
import { registrarHistorico } from './historico'
import { notificarMudanca } from './reativo'
import { DOMINIO_LOGIN, q, supabase } from './supabase'
import type { Perfil, UsuarioLogado } from './tipos'

interface LinhaUsuario { id: number; login: string; nome: string; perfil: Perfil; ativo: boolean }

function paraLogado(u: LinhaUsuario): UsuarioLogado {
  return { id: u.id, login: u.login, nome: u.nome, perfil: u.perfil }
}

/** Busca o cadastro do usuário que está logado agora (ou null) */
export async function obterUsuarioDaSessao(): Promise<UsuarioLogado | null> {
  const { data } = await supabase.auth.getSession()
  const authId = data.session?.user.id
  if (!authId) return null
  const u = await q<LinhaUsuario | null>(
    supabase.from('usuarios').select('id, login, nome, perfil, ativo').eq('authId', authId).maybeSingle(),
  )
  return u && u.ativo ? paraLogado(u) : null
}

/** Confere login e senha. Devolve o usuário ou null. */
export async function entrar(login: string, senha: string): Promise<UsuarioLogado | null> {
  const email = `${login.trim().toLowerCase()}@${DOMINIO_LOGIN}`
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
  if (error) {
    if (/invalid login credentials/i.test(error.message)) return null
    throw new Error(/fetch|network/i.test(error.message) ? 'Sem conexão com o servidor.' : error.message)
  }
  const u = await obterUsuarioDaSessao()
  if (!u) await supabase.auth.signOut() // usuário desativado
  return u
}

export async function sairDoSistema() {
  await supabase.auth.signOut()
}

/** Lista para a tela de cadastros */
export async function listarUsuarios(): Promise<(UsuarioLogado & { ativo: boolean })[]> {
  const lista = await q<LinhaUsuario[]>(supabase.from('usuarios').select('id, login, nome, perfil, ativo').order('id'))
  return lista.map((u) => ({ ...paraLogado(u), ativo: u.ativo }))
}

/** Mecânicos ativos (para escolher o responsável e para filtros) */
export async function listarMecanicos(): Promise<UsuarioLogado[]> {
  const lista = await q<LinhaUsuario[]>(
    supabase.from('usuarios').select('id, login, nome, perfil, ativo').eq('perfil', 'mecanico').eq('ativo', true).order('id'),
  )
  return lista.map(paraLogado)
}

/** Cria ou atualiza um usuário (só a gerência). Se `senha` vier vazia na edição, mantém a atual. */
export async function salvarUsuario(dados: {
  id?: number; login: string; nome: string; perfil: Perfil; senha?: string; ativo: boolean
}) {
  const login = dados.login.trim().toLowerCase()
  await q(supabase.rpc('salvar_usuario', {
    p_id: dados.id ?? null, p_login: login, p_nome: dados.nome.trim(), p_perfil: dados.perfil,
    p_senha: dados.senha ?? '', p_ativo: dados.ativo,
  }))
  await registrarHistorico(dados.id ? 'Alterou usuário' : 'Criou usuário', `${dados.nome} (${login})`)
  notificarMudanca()
}
