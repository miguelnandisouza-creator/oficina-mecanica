// Ponto de entrada: é aqui que o React "liga" o sistema dentro do <div id="root">
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { garantirDadosIniciais } from './data'
import './index.css'

const raiz = createRoot(document.getElementById('root')!)

// Na primeira vez (banco vazio), carrega os dados de exemplo antes de abrir
garantirDadosIniciais()
  .catch((erro) => console.error('Erro ao preparar o banco local:', erro))
  .finally(() => {
    raiz.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
