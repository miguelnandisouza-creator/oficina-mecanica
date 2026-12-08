// Seletor visual do nível de combustível (0 a 4 quartos do tanque)
const NIVEIS = ['Vazio', '1/4', '1/2', '3/4', 'Cheio']

export default function SeletorCombustivel({ valor, aoMudar, somenteLeitura }: {
  valor: number
  aoMudar?: (n: number) => void
  somenteLeitura?: boolean
}) {
  return (
    <div>
      {/* Barra que enche conforme o nível */}
      <div className="mb-2 flex h-6 overflow-hidden rounded-full border border-zinc-300 dark:border-zinc-700">
        {[1, 2, 3, 4].map((q) => (
          <div
            key={q}
            className={`flex-1 border-r border-white/40 last:border-r-0 transition-colors ${
              q <= valor ? (valor <= 1 ? 'bg-red-500' : valor === 2 ? 'bg-amber-400' : 'bg-emerald-500') : 'bg-zinc-200 dark:bg-zinc-800'
            }`}
          />
        ))}
      </div>
      {!somenteLeitura && (
        <div className="grid grid-cols-5 gap-2">
          {NIVEIS.map((rotulo, n) => (
            <button
              key={n}
              type="button"
              onClick={() => aoMudar?.(n)}
              className={`btn min-h-12 px-1 text-sm ${n === valor ? 'bg-destaque-500 text-white' : 'btn-secundario'}`}
            >
              ⛽ {rotulo}
            </button>
          ))}
        </div>
      )}
      {somenteLeitura && <p className="text-sm text-zinc-500">Combustível: {NIVEIS[valor]}</p>}
    </div>
  )
}
