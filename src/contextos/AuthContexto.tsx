// Contexto de autenticação: guarda QUEM está logado e oferece entrar/sair
// para qualquer tela do sistema.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { entrar as entrarNoBanco, obterUsuarioLogado, definirUsuarioAtual, type Perfil, type UsuarioLogado } from '../data'

const CHAVE_SESSAO = 'oficina.sessao'

interface ValorAuth {
  usuario: UsuarioLogado | null
  carregando: boolean
  entrar: (login: string, senha: string) => Promise<boolean>
  sair: () => void
}

const AuthContexto = createContext<ValorAuth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioLogado | null>(null)
  const [carregando, setCarregando] = useState(true)

  // Ao abrir o sistema, recupera a sessão salva no navegador
  useEffect(() => {
    const id = Number(localStorage.getItem(CHAVE_SESSAO))
    if (!id) { setCarregando(false); return }
    obterUsuarioLogado(id).then((u) => {
      setUsuario(u)
      definirUsuarioAtual(u)
      setCarregando(false)
    })
  }, [])

  async function entrar(login: string, senha: string) {
    const u = await entrarNoBanco(login, senha)
    if (!u) return false
    localStorage.setItem(CHAVE_SESSAO, String(u.id))
    definirUsuarioAtual(u)
    setUsuario(u)
    return true
  }

  function sair() {
    localStorage.removeItem(CHAVE_SESSAO)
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
