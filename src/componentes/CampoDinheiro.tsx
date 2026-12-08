// Campo para digitar valores em reais. Salva quando o campo perde o foco.
import { useEffect, useState } from 'react'
import { lerNumero } from '../utils/formatar'

const paraTexto = (n: number) => n.toFixed(2).replace('.', ',')

export default function CampoDinheiro({ valor, aoSalvar, desabilitado, className = '' }: {
  valor: number
  aoSalvar: (n: number) => void
  desabilitado?: boolean
  className?: string
}) {
  const [texto, setTexto] = useState(paraTexto(valor))
  useEffect(() => setTexto(paraTexto(valor)), [valor])

  function confirmar() {
    const n = Math.max(0, lerNumero(texto))
    setTexto(paraTexto(n))
    if (n !== valor) aoSalvar(n)
  }

  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">R$</span>
      <input
        className="campo pl-9 text-right tabular-nums"
        inputMode="decimal"
        disabled={desabilitado}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
      />
    </div>
  )
}
