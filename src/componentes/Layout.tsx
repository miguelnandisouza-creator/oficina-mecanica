// Moldura das páginas logadas: menu lateral, topo e área de conteúdo.
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { NOME_PERFIL, useAuth } from '../contextos/AuthContexto'
import { useTema } from '../contextos/TemaContexto'
import type { Perfil } from '../data'
import PlayerRadio from './PlayerRadio'

interface ItemMenu { para: string; rotulo: string; icone: string; fim?: boolean }

// Cada perfil vê SÓ o próprio menu
const MENUS: Record<Perfil, ItemMenu[]> = {
  mecanico: [
    { para: '/mecanico', rotulo: 'Meus veículos', icone: '🔧', fim: true },
    { para: '/mecanico/nova-ficha', rotulo: 'Nova ficha', icone: '📝' },
    { para: '/quadro', rotulo: 'Quadro', icone: '📋' },
  ],
  financeiro: [
    { para: '/financeiro', rotulo: 'Ordens de serviço', icone: '💰' },
    { para: '/quadro', rotulo: 'Quadro', icone: '📋' },
  ],
  gerencia: [
    { para: '/gerencia', rotulo: 'Dashboard', icone: '📊', fim: true },
    { para: '/quadro', rotulo: 'Quadro', icone: '📋' },
    { para: '/financeiro', rotulo: 'Ordens de serviço', icone: '💰' },
    { para: '/mecanico', rotulo: 'Veículos na oficina', icone: '🔧', fim: true },
    { para: '/mecanico/nova-ficha', rotulo: 'Nova ficha', icone: '📝' },
    { para: '/gerencia/cadastros', rotulo: 'Cadastros', icone: '🗂️' },
    { para: '/gerencia/historico', rotulo: 'Histórico', icone: '🕑' },
  ],
}

export default function Layout() {
  const { usuario, sair } = useAuth()
  const { tema, alternar } = useTema()
  const [menuAberto, setMenuAberto] = useState(false)
  const local = useLocation()
  if (!usuario) return null

  const itens = MENUS[usuario.perfil]
  const tituloAtual = itens.find((i) => (i.fim ? local.pathname === i.para : local.pathname.startsWith(i.para)))?.rotulo

  const menu = (
    <nav className="flex flex-col gap-1 p-3">
      {itens.map((i) => (
        <NavLink
          key={i.para}
          to={i.para}
          end={i.fim}
          onClick={() => setMenuAberto(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition ${
              isActive
                ? 'bg-destaque-500 text-white shadow'
                : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`
          }
        >
          <span className="text-lg">{i.icone}</span>
          {i.rotulo}
        </NavLink>
      ))}
      <a
        href="/quadro/tv"
        target="_blank"
        className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        <span className="text-lg">📺</span> Abrir modo TV
      </a>
    </nav>
  )

  return (
    <div className="flex min-h-screen flex-col pb-24 lg:pb-20">
      {/* Topo */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
        <button
          className="rounded-lg p-2 text-2xl lg:hidden"
          onClick={() => setMenuAberto(!menuAberto)}
          aria-label="Abrir menu"
        >
          ☰
        </button>
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destaque-500 text-xl text-white">🔧</span>
          <span className="hidden font-bold sm:inline">Oficina</span>
        </div>
        <span className="truncate text-zinc-400 lg:hidden">{tituloAtual}</span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={alternar} className="btn-secundario px-3" title="Alternar tema claro/escuro">
            {tema === 'escuro' ? '☀️' : '🌙'}
          </button>
          <div className="hidden text-right leading-tight sm:block">
            <div className="text-sm font-semibold">{usuario.nome}</div>
            <div className="text-xs text-zinc-500">{NOME_PERFIL[usuario.perfil]}</div>
          </div>
          <button onClick={sair} className="btn-secundario px-3" title="Sair">
            Sair
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Menu lateral (computador) */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r border-zinc-200 bg-white lg:block dark:border-zinc-800 dark:bg-zinc-900">
          {menu}
        </aside>

        {/* Menu deslizante (celular) */}
        {menuAberto && (
          <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenuAberto(false)}>
            <div className="absolute inset-0 bg-black/40" />
            <aside
              className="absolute left-0 top-0 h-full w-72 bg-white shadow-xl dark:bg-zinc-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="border-b border-zinc-200 p-4 dark:border-zinc-800">
                <div className="font-semibold">{usuario.nome}</div>
                <div className="text-sm text-zinc-500">{NOME_PERFIL[usuario.perfil]}</div>
              </div>
              {menu}
            </aside>
          </div>
        )}

        {/* Conteúdo da página atual */}
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      {/* Rádio da oficina: fica fora do <Outlet>, então não para ao trocar de página */}
      <PlayerRadio />
    </div>
  )
}
