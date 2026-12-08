// Pequenos blocos visuais reutilizados em várias telas
import type { ReactNode } from 'react'

/** Caixa com título, usada para separar partes de um formulário */
export function Secao({ titulo, icone, children, acoes, className = '' }: {
  titulo: string; icone?: string; children: ReactNode; acoes?: ReactNode; className?: string
}) {
  return (
    <section className={`cartao p-4 md:p-5 ${className}`}>
      <div className="mb-4 flex items-center gap-2">
        {icone && <span className="text-xl">{icone}</span>}
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {acoes && <div className="ml-auto">{acoes}</div>}
      </div>
      {children}
    </section>
  )
}

export function MensagemErro({ texto }: { texto: string }) {
  if (!texto) return null
  return (
    <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
      ⚠️ {texto}
    </p>
  )
}

export function Vazio({ texto, icone = '📭' }: { texto: string; icone?: string }) {
  return (
    <div className="cartao flex flex-col items-center gap-2 p-10 text-center text-zinc-500">
      <span className="text-4xl">{icone}</span>
      {texto}
    </div>
  )
}

/** Botão liga/desliga grande (checklist) */
export function Alternador({ ligado, aoMudar, rotulo }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string }) {
  return (
    <button
      type="button"
      onClick={() => aoMudar(!ligado)}
      className={`btn min-h-14 justify-start border-2 text-left ${
        ligado
          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
          : 'border-zinc-300 bg-white text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800'
      }`}
    >
      <span className="text-xl">{ligado ? '✅' : '⬜'}</span>
      {rotulo}
    </button>
  )
}
