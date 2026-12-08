// Mapa de avarias: desenho do veículo visto de cima onde se marcam
// riscos, amassados e partes quebradas.
import { useState } from 'react'
import type { Avaria, TipoAvaria, TipoVeiculo } from '../data'

export const INFO_AVARIA: Record<TipoAvaria, { nome: string; letra: string; cor: string; classe: string }> = {
  risco: { nome: 'Risco', letra: 'R', cor: '#eab308', classe: 'bg-yellow-500' },
  amassado: { nome: 'Amassado', letra: 'A', cor: '#f97316', classe: 'bg-orange-500' },
  quebrado: { nome: 'Quebrado', letra: 'Q', cor: '#dc2626', classe: 'bg-red-600' },
}

// Classes de cor das partes do desenho
const LATARIA = 'fill-zinc-200 stroke-zinc-500 dark:fill-zinc-700 dark:stroke-zinc-400'
const VIDRO = 'fill-sky-200 stroke-sky-500 dark:fill-sky-900 dark:stroke-sky-600'
const PNEU = 'fill-zinc-800 dark:fill-zinc-950'

/** Desenho (visto de cima) de cada tipo de veículo. Área: 200 x 400. */
function Desenho({ tipo }: { tipo: TipoVeiculo }) {
  if (tipo === 'moto') {
    return (
      <g strokeWidth="2">
        <rect x="91" y="15" width="18" height="70" rx="9" className={PNEU} />
        <line x1="50" y1="95" x2="150" y2="95" strokeWidth="6" strokeLinecap="round" className="stroke-zinc-600 dark:stroke-zinc-400" />
        <circle cx="48" cy="88" r="7" className={VIDRO} />
        <circle cx="152" cy="88" r="7" className={VIDRO} />
        <ellipse cx="100" cy="145" rx="28" ry="40" className={LATARIA} />
        <rect x="82" y="185" width="36" height="110" rx="16" className="fill-zinc-700 stroke-zinc-500 dark:fill-zinc-600" />
        <rect x="70" y="250" width="10" height="45" rx="4" className="fill-zinc-400" />
        <rect x="89" y="300" width="22" height="85" rx="10" className={PNEU} />
      </g>
    )
  }
  if (tipo === 'caminhao') {
    return (
      <g strokeWidth="2">
        {[50, 85].map((y) => (
          <g key={y}>
            <rect x="32" y={y} width="12" height="26" rx="3" className={PNEU} />
            <rect x="156" y={y} width="12" height="26" rx="3" className={PNEU} />
          </g>
        ))}
        {[270, 305, 340].map((y) => (
          <g key={y}>
            <rect x="24" y={y} width="12" height="28" rx="3" className={PNEU} />
            <rect x="164" y={y} width="12" height="28" rx="3" className={PNEU} />
          </g>
        ))}
        <rect x="42" y="12" width="116" height="100" rx="14" className={LATARIA} />
        <path d="M52 22 L148 22 L142 50 L58 50 Z" className={VIDRO} />
        <ellipse cx="34" cy="40" rx="7" ry="10" className={VIDRO} />
        <ellipse cx="166" cy="40" rx="7" ry="10" className={VIDRO} />
        <rect x="34" y="120" width="132" height="268" rx="6" className={LATARIA} />
        {[160, 200, 240, 280, 320, 360].map((y) => (
          <line key={y} x1="40" y1={y} x2="160" y2={y} className="stroke-zinc-400 dark:stroke-zinc-500" strokeWidth="1" />
        ))}
      </g>
    )
  }
  if (tipo === 'utilitario') {
    return (
      <g strokeWidth="2">
        {[60, 300].map((y) => (
          <g key={y}>
            <rect x="32" y={y} width="12" height="45" rx="4" className={PNEU} />
            <rect x="156" y={y} width="12" height="45" rx="4" className={PNEU} />
          </g>
        ))}
        <rect x="40" y="18" width="120" height="364" rx="26" className={LATARIA} />
        <path d="M52 70 Q100 58 148 70 L142 105 Q100 98 58 105 Z" className={VIDRO} />
        <ellipse cx="34" cy="95" rx="8" ry="5" className={VIDRO} />
        <ellipse cx="166" cy="95" rx="8" ry="5" className={VIDRO} />
        <rect x="52" y="115" width="96" height="255" rx="6" className="fill-zinc-300 stroke-zinc-400 dark:fill-zinc-600" />
        <line x1="100" y1="300" x2="100" y2="370" className="stroke-zinc-500" />
      </g>
    )
  }
  // Carro (padrão)
  return (
    <g strokeWidth="2">
      {[62, 288].map((y) => (
        <g key={y}>
          <rect x="34" y={y} width="12" height="48" rx="4" className={PNEU} />
          <rect x="154" y={y} width="12" height="48" rx="4" className={PNEU} />
        </g>
      ))}
      <rect x="44" y="20" width="112" height="360" rx="46" className={LATARIA} />
      <rect x="56" y="26" width="22" height="8" rx="3" className="fill-amber-200 stroke-amber-500" />
      <rect x="122" y="26" width="22" height="8" rx="3" className="fill-amber-200 stroke-amber-500" />
      <path d="M58 118 Q100 98 142 118 L134 158 Q100 148 66 158 Z" className={VIDRO} />
      <rect x="64" y="162" width="72" height="108" rx="10" className="fill-zinc-300 stroke-zinc-400 dark:fill-zinc-600" />
      <path d="M66 276 Q100 286 134 276 L140 310 Q100 322 60 310 Z" className={VIDRO} />
      <ellipse cx="38" cy="140" rx="9" ry="5" className={VIDRO} />
      <ellipse cx="162" cy="140" rx="9" ry="5" className={VIDRO} />
      <rect x="56" y="366" width="22" height="8" rx="3" className="fill-red-300 stroke-red-500" />
      <rect x="122" y="366" width="22" height="8" rx="3" className="fill-red-300 stroke-red-500" />
    </g>
  )
}

export default function MapaAvarias({ tipoVeiculo, avarias, aoMudar, somenteLeitura }: {
  tipoVeiculo: TipoVeiculo
  avarias: Avaria[]
  aoMudar?: (lista: Avaria[]) => void
  somenteLeitura?: boolean
}) {
  // Marca sendo criada ou editada
  const [rascunho, setRascunho] = useState<Avaria | null>(null)
  const editandoExistente = rascunho && avarias.some((a) => a.id === rascunho.id)

  function aoClicarNoDesenho(e: React.MouseEvent<SVGSVGElement>) {
    if (somenteLeitura) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100
    const y = ((e.clientY - r.top) / r.height) * 100
    // id simples e único (crypto.randomUUID não funciona no celular via http)
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
    setRascunho({ id, x, y, tipo: 'risco', obs: '' })
  }

  function salvar() {
    if (!rascunho || !aoMudar) return
    aoMudar(editandoExistente ? avarias.map((a) => (a.id === rascunho.id ? rascunho : a)) : [...avarias, rascunho])
    setRascunho(null)
  }

  function remover() {
    if (!rascunho || !aoMudar) return
    aoMudar(avarias.filter((a) => a.id !== rascunho.id))
    setRascunho(null)
  }

  const marcas = rascunho && !editandoExistente ? [...avarias, rascunho] : avarias

  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="mx-auto w-full max-w-[240px] shrink-0">
        <p className="mb-1 text-center text-xs font-semibold uppercase tracking-wider text-zinc-400">▲ Frente</p>
        <svg
          viewBox="0 0 200 400"
          className={`w-full select-none ${somenteLeitura ? '' : 'cursor-crosshair'}`}
          onClick={aoClicarNoDesenho}
        >
          <Desenho tipo={tipoVeiculo} />
          {marcas.map((a, i) => {
            const info = INFO_AVARIA[a.tipo]
            const ativa = rascunho?.id === a.id
            return (
              <g
                key={a.id}
                transform={`translate(${(a.x / 100) * 200} ${(a.y / 100) * 400})`}
                onClick={(e) => { e.stopPropagation(); if (!somenteLeitura) setRascunho(a) }}
                className={somenteLeitura ? '' : 'cursor-pointer'}
              >
                <circle r={ativa ? 13 : 11} fill={info.cor} stroke="white" strokeWidth="2.5" opacity={0.95} />
                <text textAnchor="middle" dy="4.5" fontSize="12" fontWeight="bold" fill="white">{i + 1}</text>
              </g>
            )
          })}
        </svg>
        <p className="mt-1 text-center text-xs font-semibold uppercase tracking-wider text-zinc-400">Traseira ▼</p>
      </div>

      <div className="flex-1 space-y-3">
        {!somenteLeitura && !rascunho && (
          <p className="rounded-lg bg-destaque-50 p-3 text-sm text-destaque-700 dark:bg-destaque-700/20 dark:text-destaque-400">
            👆 Toque no desenho onde há uma avaria para marcar.
          </p>
        )}

        {/* Painel para escolher o tipo da marca */}
        {rascunho && (
          <div className="space-y-3 rounded-lg border border-destaque-400 p-3">
            <p className="font-semibold">{editandoExistente ? 'Editar marca' : 'Nova marca'}</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(INFO_AVARIA) as TipoAvaria[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRascunho({ ...rascunho, tipo: t })}
                  className={`btn min-h-12 text-sm ${rascunho.tipo === t ? `${INFO_AVARIA[t].classe} text-white` : 'btn-secundario'}`}
                >
                  {INFO_AVARIA[t].nome}
                </button>
              ))}
            </div>
            <input className="campo" placeholder="Observação (opcional)" value={rascunho.obs}
              onChange={(e) => setRascunho({ ...rascunho, obs: e.target.value })} />
            <div className="flex gap-2">
              <button type="button" className="btn-primario flex-1" onClick={salvar}>Salvar marca</button>
              {editandoExistente && <button type="button" className="btn-perigo" onClick={remover}>Remover</button>}
              <button type="button" className="btn-secundario" onClick={() => setRascunho(null)}>Cancelar</button>
            </div>
          </div>
        )}

        {/* Lista de marcas */}
        {avarias.length === 0 ? (
          <p className="text-sm text-zinc-400">Nenhuma avaria marcada.</p>
        ) : (
          <ul className="space-y-1">
            {avarias.map((a, i) => (
              <li key={a.id} className="flex items-center gap-2 text-sm">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${INFO_AVARIA[a.tipo].classe}`}>
                  {i + 1}
                </span>
                <span className="font-medium">{INFO_AVARIA[a.tipo].nome}</span>
                {a.obs && <span className="text-zinc-500">— {a.obs}</span>}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-3 text-xs text-zinc-500">
          {(Object.keys(INFO_AVARIA) as TipoAvaria[]).map((t) => (
            <span key={t} className="flex items-center gap-1">
              <span className={`h-3 w-3 rounded-full ${INFO_AVARIA[t].classe}`} /> {INFO_AVARIA[t].nome}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
