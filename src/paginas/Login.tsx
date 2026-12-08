import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { paginaInicial, useAuth } from '../contextos/AuthContexto'
import { useTema } from '../contextos/TemaContexto'
import { carregarDadosExemplo } from '../data'

// Usuários de demonstração (para clicar e entrar rápido)
const DEMO = [
  { login: 'recepcao', rotulo: 'Recepção', perfil: 'Mecânico' },
  { login: 'mecanico1', rotulo: 'João', perfil: 'Mecânico' },
  { login: 'mecanico2', rotulo: 'Pedro', perfil: 'Mecânico' },
  { login: 'financeiro', rotulo: 'Financeiro', perfil: 'Financeiro' },
  { login: 'gerente', rotulo: 'Gerente', perfil: 'Gerência' },
]

export default function Login() {
  const { usuario, entrar } = useAuth()
  const { tema, alternar } = useTema()
  const navegar = useNavigate()
  const local = useLocation()
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to={paginaInicial(usuario.perfil)} replace />

  async function fazerLogin(l: string, s: string) {
    setErro('')
    setEnviando(true)
    const ok = await entrar(l, s)
    setEnviando(false)
    if (!ok) { setErro('Usuário ou senha incorretos.'); return }
    const voltar = (local.state as { voltarPara?: string } | null)?.voltarPara
    navegar(voltar ?? '/', { replace: true })
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault()
    fazerLogin(login, senha)
  }

  async function recarregarExemplos() {
    if (!confirm('Isso APAGA todos os dados e carrega os dados de exemplo novamente. Continuar?')) return
    await carregarDadosExemplo()
    alert('Dados de exemplo carregados!')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-destaque-700 p-4">
      <button onClick={alternar} className="btn-secundario absolute right-4 top-4 px-3">
        {tema === 'escuro' ? '☀️' : '🌙'}
      </button>
      <div className="cartao w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-destaque-500 text-4xl shadow-lg">🔧</div>
          <h1 className="text-2xl font-bold">Sistema da Oficina</h1>
          <p className="text-zinc-500">Entre com seu usuário</p>
        </div>

        <form onSubmit={aoEnviar} className="space-y-4">
          <div>
            <label className="rotulo" htmlFor="login">Usuário</label>
            <input id="login" className="campo" autoCapitalize="none" autoComplete="username"
              value={login} onChange={(e) => setLogin(e.target.value)} />
          </div>
          <div>
            <label className="rotulo" htmlFor="senha">Senha</label>
            <input id="senha" type="password" className="campo" autoComplete="current-password"
              value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          {erro && <p className="rounded-lg bg-red-100 p-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{erro}</p>}
          <button className="btn-primario btn-grande w-full" disabled={enviando || !login || !senha}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <div className="mt-8">
          <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Acesso rápido de demonstração (senha 1234)
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DEMO.map((d) => (
              <button key={d.login} onClick={() => fazerLogin(d.login, '1234')} className="btn-secundario flex-col gap-0 py-2 text-sm">
                <span className="font-semibold">{d.rotulo}</span>
                <span className="text-xs text-zinc-500">{d.perfil}</span>
              </button>
            ))}
          </div>
          <button onClick={recarregarExemplos} className="mt-4 w-full text-center text-xs text-zinc-500 underline hover:text-destaque-500">
            Carregar dados de exemplo (apaga tudo)
          </button>
        </div>
      </div>
    </div>
  )
}
