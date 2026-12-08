// Protege as páginas: só deixa entrar quem está logado e tem o perfil certo.
// A GERÊNCIA pode entrar em tudo.
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { paginaInicial, useAuth } from '../contextos/AuthContexto'
import type { Perfil } from '../data'

export default function RotaProtegida({ perfis }: { perfis?: Perfil[] }) {
  const { usuario, carregando } = useAuth()
  const local = useLocation()

  if (carregando) return <Carregando />
  // Não está logado: vai para o login (e volta para cá depois)
  if (!usuario) return <Navigate to="/login" replace state={{ voltarPara: local.pathname }} />
  // Logado, mas sem permissão: volta para a página inicial do próprio perfil
  if (perfis && usuario.perfil !== 'gerencia' && !perfis.includes(usuario.perfil)) {
    return <Navigate to={paginaInicial(usuario.perfil)} replace />
  }
  return <Outlet />
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-3 text-zinc-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-destaque-500 border-t-transparent" />
      {texto}
    </div>
  )
}
