// =====================================================================
// QUADRO KANBAN (usado na tela "Quadro" e no "Modo TV")
// Arrastar e soltar (dnd-kit) só funciona quando podeArrastar = true (gerência).
// =====================================================================
import {
  DndContext, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { LIMITE_PARADO_MS, NOME_ETAPA, ORDEM_ETAPAS, moverCartao, type CartaoQuadro, type Etapa } from '../data'
import { COR_ETAPA } from './coresEtapas'
import { IconeVeiculo } from './Veiculo'
import { dinheiro, duracao, placa as formatarPlaca } from '../utils/formatar'

interface Props {
  cartoes: CartaoQuadro[]
  agora: number
  totais?: Record<number, number> // só para financeiro/gerência
  podeArrastar?: boolean
  modoTV?: boolean
  aoClicar?: (c: CartaoQuadro) => void
}

export default function QuadroKanban({ cartoes, agora, totais, podeArrastar, modoTV, aoClicar }: Props) {
  // Sensores: o arraste só começa depois de mover 8px (assim o clique ainda funciona)
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  )

  async function aoSoltar(e: DragEndEvent) {
    if (!podeArrastar || !e.over) return
    const cartao = cartoes.find((c) => c.id === e.active.id)
    const destino = e.over.id as Etapa
    if (cartao && cartao.etapa !== destino) {
      try { await moverCartao(cartao.id, destino) } catch (err) { alert((err as Error).message) }
    }
  }

  return (
    <DndContext sensors={sensores} onDragEnd={aoSoltar}>
      <div className={`flex gap-3 ${modoTV ? 'h-full overflow-x-auto xl:overflow-x-hidden' : 'overflow-x-auto pb-4'}`}>
        {ORDEM_ETAPAS.map((etapa) => (
          <Coluna
            key={etapa}
            etapa={etapa}
            cartoes={cartoes.filter((c) => c.etapa === etapa).sort((a, b) => a.etapaDesde - b.etapaDesde)}
            agora={agora}
            totais={totais}
            podeArrastar={podeArrastar}
            modoTV={modoTV}
            aoClicar={aoClicar}
          />
        ))}
      </div>
    </DndContext>
  )
}

function Coluna({ etapa, cartoes, ...resto }: Omit<Props, 'cartoes'> & { etapa: Etapa; cartoes: CartaoQuadro[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa })
  const cor = COR_ETAPA[etapa]
  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border-t-4 ${cor.topo} ${cor.fundo} ${
        resto.modoTV ? 'w-56 shrink-0 xl:w-auto xl:min-w-0 xl:flex-1 xl:shrink' : 'w-72 shrink-0'
      } ${isOver ? 'ring-2 ring-destaque-500' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <h3 className={`font-semibold leading-tight ${resto.modoTV ? 'text-sm' : ''}`}>{NOME_ETAPA[etapa]}</h3>
        <span className={`selo ${cor.selo}`}>{cartoes.length}</span>
      </div>
      <div className={`flex flex-1 flex-col gap-2 px-2 pb-2 ${resto.modoTV ? 'overflow-y-auto xl:overflow-hidden' : 'min-h-24'}`}>
        {cartoes.map((c) => <CartaoKanban key={c.id} cartao={c} {...resto} />)}
      </div>
    </div>
  )
}

function CartaoKanban({ cartao: c, agora, totais, podeArrastar, modoTV, aoClicar }: Omit<Props, 'cartoes'> & { cartao: CartaoQuadro }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: c.id, disabled: !podeArrastar,
  })
  const tempoNaEtapa = agora - c.etapaDesde
  // Selo vermelho: parado na mesma etapa há mais de 2 dias (não vale para entregues)
  const parado = c.etapa !== 'entregue' && tempoNaEtapa > LIMITE_PARADO_MS
  const total = totais?.[c.id]

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => aoClicar?.(c)}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={`cartao relative p-3 text-left transition-shadow ${
        isDragging ? 'z-50 rotate-2 shadow-2xl' : 'hover:shadow-md'
      } ${aoClicar ? 'cursor-pointer' : ''} ${podeArrastar ? 'touch-none' : ''} ${
        parado ? 'border-red-400 dark:border-red-700' : ''
      }`}
    >
      <div className="flex items-start gap-2">
        <IconeVeiculo tipo={c.tipo} className={modoTV ? 'text-xl' : 'text-2xl'} />
        <div className="min-w-0 flex-1">
          <div className={`whitespace-nowrap font-mono font-bold tracking-wider ${modoTV ? 'text-base' : 'text-lg'}`}>{formatarPlaca(c.placa)}</div>
          <div className="truncate text-sm text-zinc-500">{c.marca} {c.modelo}</div>
        </div>
        {parado && (
          <span className="selo shrink-0 bg-red-600 text-white" title="Parado há mais de 2 dias nesta etapa">
            ⚠ Parado
          </span>
        )}
      </div>
      <div className="mt-2 space-y-0.5 text-sm">
        <div className="truncate">👤 {c.cliente}</div>
        <div className="flex items-center justify-between gap-2 text-zinc-500">
          <span className="truncate">🔧 {c.mecanico}</span>
          <span className={`shrink-0 ${parado ? 'font-semibold text-red-600' : ''}`} title="Tempo nesta etapa">
            ⏱ {duracao(tempoNaEtapa)}
          </span>
        </div>
      </div>
      {(c.trabalhando || c.orcamento === 'pendente' || total !== undefined) && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {c.trabalhando && <span className="selo animate-pulse bg-orange-500 text-white">● Trabalhando agora</span>}
          {c.orcamento === 'pendente' && <span className="selo bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-200">Orçamento enviado</span>}
          {total !== undefined && <span className="selo ml-auto bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">{dinheiro(total)}</span>}
        </div>
      )}
    </div>
  )
}
