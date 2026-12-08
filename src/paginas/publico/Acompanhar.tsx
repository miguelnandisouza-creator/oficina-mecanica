// =====================================================================
// ÁREA DO CLIENTE (pública, sem login): /acompanhar/CODIGO
// Mostra a etapa do veículo no estilo "rastreio de encomenda".
// =====================================================================
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { linkAcompanhamento, linkWhatsApp, obterAcompanhamento, responderOrcamento, useDados, type Etapa } from '../../data'
import { useTema } from '../../contextos/TemaContexto'
import CompartilharLink from '../../componentes/CompartilharLink'
import { Carregando } from '../../componentes/RotaProtegida'
import { dataHora, dinheiro, placa } from '../../utils/formatar'

// Nomes mais amigáveis para o cliente
const PASSOS: { etapa: Etapa; nome: string; descricao: string; icone: string }[] = [
  { etapa: 'entrada', nome: 'Recebido', descricao: 'Seu veículo chegou à oficina.', icone: '📥' },
  { etapa: 'diagnostico', nome: 'Em diagnóstico', descricao: 'Estamos avaliando o problema.', icone: '🔍' },
  { etapa: 'aguardando_aprovacao', nome: 'Aguardando sua aprovação', descricao: 'O orçamento está pronto.', icone: '📝' },
  { etapa: 'em_servico', nome: 'Em serviço', descricao: 'O mecânico está trabalhando no veículo.', icone: '🔧' },
  { etapa: 'aguardando_peca', nome: 'Aguardando peça', descricao: 'Esperando a chegada de uma peça.', icone: '📦' },
  { etapa: 'teste_final', nome: 'Teste final', descricao: 'Conferindo se ficou tudo certo.', icone: '🧪' },
  { etapa: 'pronto', nome: 'Pronto para retirada', descricao: 'Pode vir buscar!', icone: '✅' },
  { etapa: 'entregue', nome: 'Entregue', descricao: 'Obrigado pela preferência!', icone: '🏁' },
]

export default function Acompanhar() {
  const codigo = (useParams().codigo ?? '').toUpperCase()
  const d = useDados(() => obterAcompanhamento(codigo), [codigo])
  const { tema, alternar } = useTema()
  const [respondendo, setRespondendo] = useState(false)
  const [erro, setErro] = useState('')

  if (d === undefined) return <Carregando />
  if (d === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="text-5xl">🔎</span>
        <h1 className="text-xl font-bold">Link não encontrado</h1>
        <p className="text-zinc-500">Confira o código <b>{codigo}</b> com a oficina.</p>
      </div>
    )
  }

  // Quais passos mostrar: os opcionais só aparecem se o veículo passou por eles
  const visitadas = new Set(d.historicoEtapas.map((h) => h.etapa))
  const passos = PASSOS.filter((p) =>
    (p.etapa !== 'aguardando_peca' || visitadas.has(p.etapa)) &&
    (p.etapa !== 'aguardando_aprovacao' || visitadas.has(p.etapa) || d.orcamento))
  const indiceAtual = passos.findIndex((p) => p.etapa === d.etapa)
  // Data da última vez que entrou em cada etapa
  const quando = (e: Etapa) => [...d.historicoEtapas].reverse().find((h) => h.etapa === e)?.em

  async function responder(aprovar: boolean) {
    const msg = aprovar
      ? `Aprovar o orçamento de ${dinheiro(d!.orcamento!.totais.total)}? O serviço começa em seguida.`
      : 'Recusar o orçamento? O veículo será liberado para retirada.'
    if (!confirm(msg)) return
    setErro('')
    setRespondendo(true)
    try { await responderOrcamento(codigo, aprovar) } catch (e) { setErro((e as Error).message) }
    setRespondendo(false)
  }

  return (
    <div className="min-h-screen bg-zinc-100 pb-10 dark:bg-zinc-950">
      {/* Topo com a marca da oficina */}
      <header className="bg-gradient-to-r from-zinc-900 to-destaque-700 px-4 pb-16 pt-6 text-white">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {d.oficina.logo
            ? <img src={d.oficina.logo} alt="" className="h-12 w-12 rounded-lg bg-white object-contain" />
            : <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-destaque-500 text-2xl">🔧</span>}
          <div className="flex-1">
            <div className="font-bold">{d.oficina.nome}</div>
            <div className="text-sm text-white/70">Acompanhamento do seu veículo</div>
          </div>
          <button onClick={alternar} className="rounded-lg bg-white/10 px-3 py-2">{tema === 'escuro' ? '☀️' : '🌙'}</button>
        </div>
      </header>

      <main className="mx-auto -mt-12 max-w-xl space-y-4 px-4">
        {/* Veículo e situação atual */}
        <div className="cartao p-5 text-center">
          <p className="text-zinc-500">Olá, {d.primeiroNome}! 👋</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider">{placa(d.veiculo.placa)}</p>
          <p className="text-zinc-500">{d.veiculo.marca} {d.veiculo.modelo} · {d.veiculo.cor}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-destaque-500 px-4 py-2 font-semibold text-white">
            {passos[indiceAtual]?.icone} {passos[indiceAtual]?.nome}
          </div>
        </div>

        {/* ---------- Orçamento ---------- */}
        {d.orcamento && (
          <div className={`cartao p-5 ${d.etapa === 'aguardando_aprovacao' ? 'border-2 border-violet-400' : ''}`}>
            <h2 className="mb-3 text-lg font-bold">📝 Orçamento</h2>
            <ul className="space-y-1 text-sm">
              {d.orcamento.servicos.map((s, i) => (
                <li key={`s${i}`} className="flex justify-between gap-2"><span>🛠 {s.descricao}</span><span className="tabular-nums">{dinheiro(s.preco)}</span></li>
              ))}
              {d.orcamento.pecas.map((p, i) => (
                <li key={`p${i}`} className="flex justify-between gap-2">
                  <span>🔩 {p.quantidade}× {p.nome}</span><span className="tabular-nums">{dinheiro(p.quantidade * p.precoUnitario)}</span>
                </li>
              ))}
              {d.orcamento.totais.maoDeObra > 0 && <li className="flex justify-between"><span>Mão de obra</span><span className="tabular-nums">{dinheiro(d.orcamento.totais.maoDeObra)}</span></li>}
              {d.orcamento.totais.desconto > 0 && <li className="flex justify-between text-emerald-600"><span>Desconto</span><span className="tabular-nums">− {dinheiro(d.orcamento.totais.desconto)}</span></li>}
            </ul>
            <div className="mt-3 flex justify-between border-t border-zinc-200 pt-3 text-xl font-bold dark:border-zinc-800">
              <span>Total</span><span className="text-destaque-600">{dinheiro(d.orcamento.totais.total)}</span>
            </div>

            {d.etapa === 'aguardando_aprovacao' ? (
              <div className="mt-4 space-y-2">
                {erro && <p className="text-sm text-red-600">{erro}</p>}
                <button className="btn-sucesso btn-grande w-full" disabled={respondendo} onClick={() => responder(true)}>✔ Aprovar orçamento</button>
                <button className="btn-secundario w-full" disabled={respondendo} onClick={() => responder(false)}>Recusar</button>
              </div>
            ) : (
              <p className={`mt-3 rounded-lg p-2 text-center text-sm font-medium ${
                d.situacaoOrcamento === 'recusado'
                  ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                {d.situacaoOrcamento === 'recusado' ? 'Orçamento recusado' : '✓ Orçamento aprovado'}
              </p>
            )}
          </div>
        )}

        {/* ---------- Linha do tempo (rastreio) ---------- */}
        <div className="cartao p-5">
          <h2 className="mb-4 text-lg font-bold">📍 Andamento</h2>
          <ol className="relative">
            {passos.map((p, i) => {
              const feito = i < indiceAtual
              const atual = i === indiceAtual
              const em = feito || atual ? quando(p.etapa) : undefined
              return (
                <li key={p.etapa} className="relative flex gap-4 pb-6 last:pb-0">
                  {/* Linha vertical ligando os passos */}
                  {i < passos.length - 1 && (
                    <span className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${feito ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'}`} />
                  )}
                  <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
                    feito ? 'bg-emerald-500 text-white'
                      : atual ? 'bg-destaque-500 text-white ring-4 ring-destaque-500/30'
                        : 'bg-zinc-200 text-zinc-400 dark:bg-zinc-800'}`}>
                    {feito ? '✓' : p.icone}
                  </span>
                  <div className={!feito && !atual ? 'opacity-50' : ''}>
                    <div className={`font-semibold ${atual ? 'text-destaque-600' : ''}`}>{p.nome}</div>
                    {(atual || feito) && <div className="text-sm text-zinc-500">{atual ? p.descricao : ''}</div>}
                    {em && <div className="text-xs text-zinc-400">{dataHora(em)}</div>}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {/* ---------- Compartilhar ---------- */}
        <div className="cartao space-y-3 p-5">
          <h2 className="text-lg font-bold">🔗 Compartilhar</h2>
          <CompartilharLink
            link={linkAcompanhamento(d.codigo)}
            telefone=""
            mensagem={`Acompanhe o serviço do veículo ${placa(d.veiculo.placa)} na ${d.oficina.nome}: ${linkAcompanhamento(d.codigo)}`}
          />
          {d.oficina.telefone && (
            <a className="btn-secundario w-full" target="_blank" rel="noreferrer"
              href={linkWhatsApp(d.oficina.telefone, `Olá! Sobre o veículo ${placa(d.veiculo.placa)} (código ${d.codigo})…`)}>
              📞 Falar com a oficina
            </a>
          )}
        </div>
        <p className="text-center text-xs text-zinc-400">Código de acompanhamento: {d.codigo}</p>
      </main>
    </div>
  )
}
