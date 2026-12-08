// Contexto de autenticação: guarda QUEM está logado e oferece entrar/sair
// para qualquer tela do sistema.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  entrar as entrarNoBanco, sairDoSistema, obterUsuarioDaSessao, definirUsuarioAtual, garantirDadosIniciais,
  type Perfil, type UsuarioLogado,
} from '../data'

interface ValorAuth {
  usuario: UsuarioLogado | null
  carregando: boolean
  entrar: (login: string, senha: string) => Promise<boolean>
  sair: () => void
}

const AuthContexto = createContext<ValorAuth | null>(null)

/** Na primeira vez (banco vazio), carrega os dados de exemplo */
async function prepararBanco() {
  try {
    await garantirDadosIniciais()
  } catch (erro) {
    console.error('Erro ao preparar os dados iniciais:', erro)
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioLogado | null>(null)
  const [carregando, setCarregando] = useState(true)

  // Ao abrir o sistema, recupera a sessão salva pelo Supabase no navegador
  useEffect(() => {
    obterUsuarioDaSessao()
      .then(async (u) => {
        definirUsuarioAtual(u)
        if (u) await prepararBanco()
        setUsuario(u)
      })
      .catch((erro) => console.error('Erro ao recuperar a sessão:', erro))
      .finally(() => setCarregando(false))
  }, [])

  async function entrar(login: string, senha: string) {
    const u = await entrarNoBanco(login, senha)
    if (!u) return false
    definirUsuarioAtual(u)
    await prepararBanco()
    setUsuario(u)
    return true
  }

  function sair() {
    sairDoSistema().catch((erro) => console.error('Erro ao sair:', erro))
    definirUsuarioAtual(null)
    setUsuario(null)
  }

  return <AuthContexto.Provider value={{ usuario, carregando, entrar, sair }}>{children}</AuthContexto.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContexto)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}

/** Página inicial de cada perfil */
export function paginaInicial(perfil: Perfil) {
  if (perfil === 'mecanico') return '/mecanico'
  if (perfil === 'financeiro') return '/financeiro'
  return '/gerencia'
}

export const NOME_PERFIL: Record<Perfil, string> = {
  mecanico: 'Mecânico',
  financeiro: 'Financeiro',
  gerencia: 'Gerência',
}
