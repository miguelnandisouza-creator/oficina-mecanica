// Devolve a hora atual e se atualiza sozinho a cada X milissegundos.
// Serve para textos como "há 3 h" e para o cronômetro andarem na tela.
import { useEffect, useState } from 'react'

export function useAgora(intervaloMs = 30_000) {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return agora
}
