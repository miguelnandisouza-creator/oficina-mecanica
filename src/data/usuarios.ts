// Usuários e login
import { db } from './db'
import { registrarHistorico } from './historico'
import type { Usuario, UsuarioLogado } from './tipos'

function semSenha(u: Usuario): UsuarioLogado {
  return { id: u.id!, login: u.login, nome: u.nome, perfil: u.perfil }
}

/** Confere login e senha. Devolve o usuário (sem a senha) ou null. */
export async function entrar(login: string, senha: string): Promise<UsuarioLogado | null> {
  const u = await db.usuarios.where('login').equals(login.trim().toLowerCase()).first()
  if (!u || !u.ativo || u.senha !== senha) return null
  return semSenha(u)
}

export async function obterUsuarioLogado(id: number): Promise<UsuarioLogado | null> {
  const u = await db.usuarios.get(id)
  return u && u.ativo ? semSenha(u) : null
}

/** Lista para a tela de cadastros (sem senha) */
export async function listarUsuarios(): Promise<(UsuarioLogado & { ativo: boolean })[]> {
  const lista = await db.usuarios.toArray()
  return lista.map((u) => ({ ...semSenha(u), ativo: u.ativo }))
}

/** Mecânicos ativos (para escolher o responsável e para filtros) */
export async function listarMecanicos(): Promise<UsuarioLogado[]> {
  const lista = await db.usuarios.where('perfil').equals('mecanico').toArray()
  return lista.filter((u) => u.ativo).map(semSenha)
}

/** Cria ou atualiza um usuário. Se `senha` vier vazia na edição, mantém a atual. */
export async function salvarUsuario(dados: {
  id?: number; login: string; nome: string; perfil: Usuario['perfil']; senha?: string; ativo: boolean
}) {
  const login = dados.login.trim().toLowerCase()
  const existente = await db.usuarios.where('login').equals(login).first()
  if (existente && existente.id !== dados.id) throw new Error('Já existe um usuário com esse login.')

  if (dados.id) {
    const atual = await db.usuarios.get(dados.id)
    if (!atual) throw new Error('Usuário não encontrado.')
    await db.usuarios.put({
      ...atual, login, nome: dados.nome, perfil: dados.perfil, ativo: dados.ativo,
      senha: dados.senha ? dados.senha : atual.senha,
    })
    await registrarHistorico('Alterou usuário', `${dados.nome} (${login})`)
  } else {
    if (!dados.senha) throw new Error('Informe uma senha.')
    await db.usuarios.add({ login, nome: dados.nome, perfil: dados.perfil, senha: dados.senha, ativo: dados.ativo })
    await registrarHistorico('Criou usuário', `${dados.nome} (${login})`)
  }
}
