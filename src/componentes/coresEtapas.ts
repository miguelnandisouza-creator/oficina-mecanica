// Cor de cada coluna do quadro (as classes precisam estar escritas por
// inteiro para o Tailwind encontrá-las)
import type { Etapa } from '../data'

export const COR_ETAPA: Record<Etapa, { topo: string; fundo: string; selo: string; hex: string }> = {
  entrada: {
    topo: 'border-t-slate-500', fundo: 'bg-slate-100 dark:bg-slate-900/40',
    selo: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200', hex: '#64748b',
  },
  diagnostico: {
    topo: 'border-t-sky-500', fundo: 'bg-sky-50 dark:bg-sky-950/30',
    selo: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200', hex: '#0ea5e9',
  },
  aguardando_aprovacao: {
    topo: 'border-t-violet-500', fundo: 'bg-violet-50 dark:bg-violet-950/30',
    selo: 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200', hex: '#8b5cf6',
  },
  em_servico: {
    topo: 'border-t-orange-500', fundo: 'bg-orange-50 dark:bg-orange-950/30',
    selo: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200', hex: '#f97316',
  },
  aguardando_peca: {
    topo: 'border-t-amber-500', fundo: 'bg-amber-50 dark:bg-amber-950/30',
    selo: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', hex: '#f59e0b',
  },
  teste_final: {
    topo: 'border-t-cyan-500', fundo: 'bg-cyan-50 dark:bg-cyan-950/30',
    selo: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200', hex: '#06b6d4',
  },
  pronto: {
    topo: 'border-t-emerald-500', fundo: 'bg-emerald-50 dark:bg-emerald-950/30',
    selo: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200', hex: '#10b981',
  },
  entregue: {
    topo: 'border-t-zinc-400', fundo: 'bg-zinc-100 dark:bg-zinc-900/60',
    selo: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300', hex: '#a1a1aa',
  },
}
