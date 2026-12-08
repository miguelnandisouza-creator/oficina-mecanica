// =====================================================================
// DASHBOARD DO DIA (gerência)
// =====================================================================
import { Link } from 'react-router-dom'
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { obterDashboard, useDados } from '../../data'
import { useTema } from '../../contextos/TemaContexto'
import { Carregando } from '../../componentes/RotaProtegida'
import { Secao } from '../../componentes/ui'
import { COR_ETAPA } from '../../componentes/coresEtapas'
import { dinheiro, duracao, haQuantoTempo, placa } from '../../utils/formatar'
import { useAgora } from '../../utils/useAgora'

const LARANJA = '#f97316'

export default function Dashboard() {
  const agora = useAgora(60_000)
  // "agora" como dependência: recalcula a cada minuto (além de quando o banco muda)
  const d = useDados(obterDashboard, [agora])
  const { tema } = useTema()
  if (!d) return <Carregando />

  // Cores discretas para eixos e grade, adequadas a cada tema
  const corEixo = tema === 'escuro' ? '#a1a1aa' : '#71717a'
  const corGrade = tema === 'escuro' ? '#27272a' : '#e4e4e7'
  const estiloDica = {
    contentStyle: {
      background: tema === 'escuro' ? '#18181b' : '#fff',
      border: `1px solid ${corGrade}`, borderRadius: 8, fontSize: 13,
    },
    labelStyle: { color: tema === 'escuro' ? '#fafafa' : '#18181b', fontWeight: 600 },
    itemStyle: { color: tema === 'escuro' ? '#e4e4e7' : '#3f3f46' },
    cursor: { fill: tema === 'escuro' ? '#ffffff10' : '#00000008' },
  }
  const eixo = { stroke: corEixo, fontSize: 12, tickLine: false, axisLine: false }
  const totalPatio = d.porEtapa.reduce((s, e) => s + e.quantidade, 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <h1 className="titulo-pagina mr-auto">📊 Dashboard do dia</h1>
        <span className="text-sm text-zinc-500">
          {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
      </div>

      {/* ---------- Números de destaque ---------- */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Numero rotulo="No pátio" valor={String(totalPatio)} icone="🅿️" />
        <Numero rotulo="Entradas hoje" valor={String(d.entradasHoje)} icone="📥" />
        <Numero rotulo="OS abertas" valor={String(d.osAbertas)} icone="📂" />
        <Numero rotulo="Finalizados hoje" valor={String(d.finalizadosHoje)} icone="✅" />
        <Numero rotulo="Faturamento hoje" valor={dinheiro(d.faturamentoDia)} icone="💵" destaque />
        <Numero rotulo="Faturamento do mês" valor={dinheiro(d.faturamentoMes)} icone="📅" destaque />
        <Numero rotulo="Ticket médio (mês)" valor={dinheiro(d.ticketMedio)} icone="🎯" />
        <Numero rotulo="Permanência média" valor={d.tempoMedioPermanenciaMs ? duracao(d.tempoMedioPermanenciaMs) : '—'} icone="⏳" />
      </div>

      {/* ---------- Alertas de gargalo ---------- */}
      {(d.parados.length > 0 || d.estoqueBaixo.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Secao titulo={`Parados há mais de 2 dias (${d.parados.length})`} icone="🚨"
            className="border-red-300 dark:border-red-900">
            {d.parados.length === 0 ? <p className="text-sm text-zinc-400">Nenhum. 👏</p> : (
              <ul className="space-y-1 text-sm">
                {d.parados.map((p) => (
                  <li key={p.cartaoId}>
                    <Link to={`/mecanico/veiculo/${p.cartaoId}`} className="flex flex-wrap gap-x-2 hover:text-destaque-600">
                      <b className="font-mono">{placa(p.placa)}</b>
                      <span className="text-zinc-500">{p.modelo}</span>
                      <span>· {p.etapa}</span>
                      <span className="ml-auto font-semibold text-red-600">{haQuantoTempo(p.desde)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Secao>
          <Secao titulo={`Peças com estoque baixo (${d.estoqueBaixo.length})`} icone="📦"
            className="border-amber-300 dark:border-amber-900"
            acoes={<Link to="/gerencia/cadastros?aba=pecas" className="text-sm text-destaque-600 hover:underline">Ver estoque</Link>}>
            {d.estoqueBaixo.length === 0 ? <p className="text-sm text-zinc-400">Estoque em dia.</p> : (
              <ul className="space-y-1 text-sm">
                {d.estoqueBaixo.map((p) => (
                  <li key={p.nome} className="flex justify-between gap-2">
                    <span>⚠️ {p.nome}</span>
                    <span className="tabular-nums text-zinc-500">
                      <b className={p.quantidade === 0 ? 'text-red-600' : 'text-amber-600'}>{p.quantidade}</b> / mín. {p.minimo}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Secao>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {/* ---------- Veículos por etapa ---------- */}
        <Secao titulo="Veículos no pátio por etapa" icone="🚗">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={d.porEtapa} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke={corGrade} />
                <XAxis type="number" allowDecimals={false} {...eixo} />
                <YAxis type="category" dataKey="nome" width={150} {...eixo} />
                <Tooltip {...estiloDica} formatter={(v) => [`${v} veículo(s)`, 'Quantidade']} />
                {/* Cada barra usa a cor da sua coluna no quadro, para casar com o Kanban */}
                <Bar dataKey="quantidade" radius={[0, 4, 4, 0]} maxBarSize={22}
                  shape={(props: any) => {
                    const { x, y, width, height, payload } = props
                    if (!width) return <g />
                    const r = Math.min(4, width / 2)
                    return (
                      <path fill={COR_ETAPA[payload.etapa as keyof typeof COR_ETAPA].hex}
                        d={`M${x},${y} h${width - r} a${r},${r} 0 0 1 ${r},${r} v${height - 2 * r} a${r},${r} 0 0 1 -${r},${r} h-${width - r} Z`} />
                    )
                  }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Secao>

        {/* ---------- Faturamento 30 dias ---------- */}
        <Secao titulo="Faturamento dos últimos 30 dias" icone="📈">
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={d.faturamento30} margin={{ left: 8, right: 16, top: 8 }}>
                <CartesianGrid vertical={false} stroke={corGrade} />
                <XAxis dataKey="dia" interval="preserveStartEnd" minTickGap={24} {...eixo} />
                <YAxis width={72} tickFormatter={(v) => `R$ ${Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)} mil` : v}`} {...eixo} />
                <Tooltip {...estiloDica} formatter={(v) => [dinheiro(Number(v)), 'Faturamento']} cursor={{ stroke: corEixo, strokeDasharray: '3 3' }} />
                <Line type="monotone" dataKey="valor" stroke={LARANJA} strokeWidth={2} dot={false}
                  activeDot={{ r: 5, stroke: tema === 'escuro' ? '#18181b' : '#fff', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Secao>

        {/* ---------- Serviços mais realizados ---------- */}
        <Secao titulo="Serviços mais realizados (30 dias)" icone="🛠️">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={d.servicosMaisRealizados} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke={corGrade} />
                <XAxis type="number" allowDecimals={false} {...eixo} />
                <YAxis type="category" dataKey="nome" width={190} {...eixo} />
                <Tooltip {...estiloDica} formatter={(v) => [`${v} vez(es)`, 'Realizado']} />
                <Bar dataKey="quantidade" fill={LARANJA} radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Secao>

        {/* ---------- Produtividade: dois gráficos (escalas diferentes, nunca 2 eixos) ---------- */}
        <Secao titulo="Produtividade por mecânico (30 dias)" icone="🧑‍🔧">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-sm font-medium text-zinc-500">Serviços finalizados</p>
              <div className="h-60">
                <ResponsiveContainer>
                  <BarChart data={d.produtividade} margin={{ top: 8 }}>
                    <CartesianGrid vertical={false} stroke={corGrade} />
                    <XAxis dataKey="mecanico" {...eixo} />
                    <YAxis allowDecimals={false} width={32} {...eixo} />
                    <Tooltip {...estiloDica} formatter={(v) => [`${v}`, 'Serviços']} />
                    <Bar dataKey="servicos" fill={LARANJA} radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-zinc-500">Horas trabalhadas</p>
              <div className="h-60">
                <ResponsiveContainer>
                  <BarChart data={d.produtividade} margin={{ top: 8 }}>
                    <CartesianGrid vertical={false} stroke={corGrade} />
                    <XAxis dataKey="mecanico" {...eixo} />
                    <YAxis width={32} {...eixo} />
                    <Tooltip {...estiloDica} formatter={(v) => [`${String(v).replace('.', ',')} h`, 'Horas']} />
                    <Bar dataKey="horas" fill={LARANJA} radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </Secao>
      </div>
    </div>
  )
}

/** Cartão de número de destaque */
function Numero({ rotulo, valor, icone, destaque }: { rotulo: string; valor: string; icone: string; destaque?: boolean }) {
  return (
    <div className={`cartao p-4 ${destaque ? 'border-destaque-400' : ''}`}>
      <div className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-zinc-500">
        <span>{icone}</span>{rotulo}
      </div>
      <div className="mt-1 truncate text-lg font-bold tabular-nums sm:text-2xl" title={valor}>{valor}</div>
    </div>
  )
}
