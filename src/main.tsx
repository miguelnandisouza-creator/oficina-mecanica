// Ponto de entrada: é aqui que o React "liga" o sistema dentro do <div id="root">
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { supabaseConfigurado } from './data'
import { CAMINHO_RETORNO, concluirRetornoSpotify } from './utils/spotify'
import './index.css'

/** Aviso mostrado quando o arquivo .env ainda não tem o endereço e a chave do Supabase */
function ConfiguracaoFaltando() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4 text-zinc-900">
      <div className="max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-3 text-2xl font-bold">⚙️ Falta configurar o banco de dados</h1>
        <p className="mb-3">
          Crie (ou complete) o arquivo <b>.env</b> na pasta do projeto com estas duas linhas:
        </p>
        <pre className="mb-3 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-sm text-green-300">
{`VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...`}
        </pre>
        <p className="mb-3 text-sm text-zinc-600">
          <b>No seu computador:</b> depois pare o sistema (Ctrl+C no terminal) e rode <b>npm run dev</b> de novo.
        </p>
        <p className="text-sm text-zinc-600">
          <b>Na Vercel:</b> cadastre essas duas variáveis em <b>Settings → Environment Variables</b> e depois
          faça <b>Deployments → ⋯ → Redeploy</b>. Veja o passo a passo no README.md.
        </p>
      </div>
    </div>
  )
}

function ligar() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {supabaseConfigurado ? <App /> : <ConfiguracaoFaltando />}
    </StrictMode>,
  )
}

// Voltando do login do Spotify? Termina o login antes de abrir o sistema.
if (window.location.pathname === CAMINHO_RETORNO) concluirRetornoSpotify().finally(ligar)
else ligar()
