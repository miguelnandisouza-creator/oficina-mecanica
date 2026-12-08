// =====================================================================
// ROTAS: qual tela abre em cada endereço, e quem pode ver cada uma
// =====================================================================
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, paginaInicial, useAuth } from './contextos/AuthContexto'
import { TemaProvider } from './contextos/TemaContexto'
import { RadioProvider } from './contextos/RadioContexto'
import { SpotifyProvider } from './contextos/SpotifyContexto'
import RotaProtegida, { Carregando } from './componentes/RotaProtegida'
import Layout from './componentes/Layout'
import Login from './paginas/Login'
import MeusVeiculos from './paginas/mecanico/MeusVeiculos'
import NovaFicha from './paginas/mecanico/NovaFicha'
import Execucao from './paginas/mecanico/Execucao'
import Quadro from './paginas/Quadro'
import QuadroTV from './paginas/QuadroTV'
import ListaOS from './paginas/financeiro/ListaOS'
import DetalheOS from './paginas/financeiro/DetalheOS'
import ImprimirOS from './paginas/financeiro/ImprimirOS'
import Dashboard from './paginas/gerencia/Dashboard'
import Cadastros from './paginas/gerencia/Cadastros'
import Historico from './paginas/gerencia/Historico'
import Acompanhar from './paginas/publico/Acompanhar'

/** Endereço "/" leva cada um para a sua página inicial */
function Inicio() {
  const { usuario, carregando } = useAuth()
  if (carregando) return <Carregando />
  return <Navigate to={usuario ? paginaInicial(usuario.perfil) : '/login'} replace />
}

export default function App() {
  return (
    <TemaProvider>
      <AuthProvider>
        <RadioProvider>
        <SpotifyProvider>
          <BrowserRouter>
            <Routes>
              {/* Públicas (sem login) */}
              <Route path="/login" element={<Login />} />
              <Route path="/acompanhar/:codigo" element={<Acompanhar />} />

              {/* Logado, mas SEM o menu (tela cheia) */}
              <Route element={<RotaProtegida />}>
                <Route path="/quadro/tv" element={<QuadroTV />} />
              </Route>
              <Route element={<RotaProtegida perfis={['financeiro']} />}>
                <Route path="/financeiro/os/:id/imprimir" element={<ImprimirOS />} />
              </Route>

              {/* Logado, COM o menu */}
              <Route element={<RotaProtegida />}>
                <Route element={<Layout />}>
                  <Route path="/quadro" element={<Quadro />} />

                  <Route element={<RotaProtegida perfis={['mecanico']} />}>
                    <Route path="/mecanico" element={<MeusVeiculos />} />
                    <Route path="/mecanico/nova-ficha" element={<NovaFicha />} />
                    <Route path="/mecanico/veiculo/:cartaoId" element={<Execucao />} />
                  </Route>

                  <Route element={<RotaProtegida perfis={['financeiro']} />}>
                    <Route path="/financeiro" element={<ListaOS />} />
                    <Route path="/financeiro/os/:id" element={<DetalheOS />} />
                  </Route>

                  {/* perfis={[]}: só a gerência passa (ela passa em todas) */}
                  <Route element={<RotaProtegida perfis={[]} />}>
                    <Route path="/gerencia" element={<Dashboard />} />
                    <Route path="/gerencia/cadastros" element={<Cadastros />} />
                    <Route path="/gerencia/historico" element={<Historico />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Inicio />} />
            </Routes>
          </BrowserRouter>
        </SpotifyProvider>
        </RadioProvider>
      </AuthProvider>
    </TemaProvider>
  )
}
