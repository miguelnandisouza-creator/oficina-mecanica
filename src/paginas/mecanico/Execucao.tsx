// =====================================================================
// EXECUÇÃO DO SERVIÇO (tela do mecânico): nenhum valor em dinheiro aqui.
// Tudo o que é registrado vai preenchendo a OS automaticamente.
// =====================================================================
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  adicionarFotoExecucao, adicionarPecaExecucao, adicionarServicoExecucao, executarAcao,
  linkAcompanhamento, listarPecasParaMecanico, listarServicosParaMecanico, NOME_ETAPA, obterExecucao,
  removerFotoExecucao, removerPecaExecucao, removerServicoExecucao, salvarObservacoesExecucao, useDados,
  type AcaoDisponivel, type DadosExecucao,
} from '../../data'
import { Carregando } from '../../componentes/RotaProtegida'
import { COR_ETAPA } from '../../componentes/coresEtapas'
import { IconeVeiculo } from '../../componentes/Veiculo'
import { MensagemErro, Secao, Vazio } from '../../componentes/ui'
import Fotos from '../../componentes/Fotos'
import MapaAvarias from '../../componentes/MapaAvarias'
import SeletorCombustivel from '../../componentes/SeletorCombustivel'
import { cronometro, duracao, placa } from '../../utils/formatar'
import { useAgora } from '../../utils/useAgora'

const ESTILO_BOTAO: Record<AcaoDisponivel['estilo'], string> = {
  primario: 'btn-primario', secundario: 'btn-secundario', sucesso: 'btn-sucesso', perigo: 'btn-perigo',
}

export default function Execucao() {
  const cartaoId = Number(useParams().cartaoId)
  const local = useLocation()
  const dados = useDados(() => obterExecucao(cartaoId), [cartaoId])
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState((local.state as { mensagem?: string } | null)?.mensagem ?? '')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  if (dados === undefined) return <Carregando />
  if (dados === null) return <Vazio texto="Veículo não encontrado." icone="🤷" />

  // Executa uma função mostrando erro amigável se der problema
  async function tentar(fn: () => Promise<unknown>) {
    setErro('')
    setOcupado(true)
    try { await fn() } catch (e) { setErro((e as Error).message) }
    setOcupado(false)
  }

  async function aoClicarAcao(a: AcaoDisponivel) {
    if (a.acao === 'finalizar' && !confirm('Finalizar o serviço e mandar para o teste final?')) return
    if (a.acao === 'entregar' && !confirm('Confirmar a entrega do veículo ao cliente?')) return
    await tentar(() => executarAcao(cartaoId, a.acao))
  }

  const cor = COR_ETAPA[dados.etapa]
  const podeEditar = dados.etapa !== 'entregue' && !dados.paga

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/mecanico" className="text-sm text-zinc-500 hover:text-destaque-500">← Voltar</Link>

      {aviso && (
        <p className="rounded-lg bg-emerald-100 p-3 font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">✅ {aviso}</p>
      )}
      <MensagemErro texto={erro} />

      {/* ---------- Cabeçalho ---------- */}
      <div className="cartao overflow-hidden">
        <div className="h-2" style={{ background: cor.hex }} />
        <div className="flex flex-wrap items-center gap-4 p-4">
          <IconeVeiculo tipo={dados.veiculo.tipo} className="text-5xl" />
          <div className="min-w-0 flex-1">
            <div className="font-mono text-3xl font-bold tracking-wider">{placa(dados.veiculo.placa)}</div>
            <div className="text-zinc-500">
              {dados.veiculo.marca} {dados.veiculo.modelo} {dados.veiculo.ano} · {dados.veiculo.cor}
            </div>
            <div className="text-sm">👤 {dados.cliente.nome} · 🔧 {dados.mecanico}</div>
          </div>
          <div className="text-right">
            <span className={`selo text-sm ${cor.selo}`}>{NOME_ETAPA[dados.etapa]}</span>
            <div className="mt-1 text-xs text-zinc-500">nesta etapa há {duracao(Date.now() - dados.etapaDesde)}</div>
          </div>
        </div>
      </div>

      {/* ---------- Cronômetro e ações ---------- */}
      <Cronometro dados={dados} />
      {dados.acoes.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-3">
          {dados.acoes.map((a, i) => (
            <button key={a.acao} disabled={ocupado} onClick={() => aoClicarAcao(a)}
              className={`${ESTILO_BOTAO[a.estilo]} btn-grande ${i === 0 ? 'sm:col-span-3 text-xl' : ''}`}>
              {a.rotulo}
            </button>
          ))}
        </div>
      )}
      {dados.paga && <p className="rounded-lg bg-zinc-200 p-3 text-sm dark:bg-zinc-800">🔒 Este serviço já foi fechado pelo financeiro. Não é possível alterar.</p>}

      {/* ---------- Reclamação ---------- */}
      <Secao titulo="Reclamação do cliente" icone="💬">
        <p className="text-lg">{dados.ficha.reclamacao || '—'}</p>
      </Secao>

      {/* ---------- Serviços ---------- */}
      <ServicosFeitos dados={dados} podeEditar={podeEditar} tentar={tentar} />

      {/* ---------- Peças ---------- */}
      <PecasUsadas dados={dados} podeEditar={podeEditar} tentar={tentar} />

      {/* ---------- Observações ---------- */}
      <Observacoes dados={dados} podeEditar={podeEditar} tentar={tentar} />

      {/* ---------- Fotos ---------- */}
      <div className="grid gap-4 md:grid-cols-2">
        <Secao titulo="Fotos: antes" icone="📷">
          <Fotos fotos={dados.fotosAntes} somenteLeitura={!podeEditar}
            aoAdicionar={(f) => tentar(() => adicionarFotoExecucao(cartaoId, 'antes', f))}
            aoRemover={(i) => tentar(() => removerFotoExecucao(cartaoId, 'antes', i))} />
        </Secao>
        <Secao titulo="Fotos: depois" icone="✨">
          <Fotos fotos={dados.fotosDepois} somenteLeitura={!podeEditar}
            aoAdicionar={(f) => tentar(() => adicionarFotoExecucao(cartaoId, 'depois', f))}
            aoRemover={(i) => tentar(() => removerFotoExecucao(cartaoId, 'depois', i))} />
        </Secao>
      </div>

      {/* ---------- Dados da ficha de entrada ---------- */}
      <details className="cartao p-4">
        <summary className="cursor-pointer text-lg font-semibold">📝 Ficha de entrada (checklist, avarias, fotos)</summary>
        <div className="mt-4 space-y-4">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div>Km na entrada: <b>{dados.ficha.km.toLocaleString('pt-BR')}</b></div>
            <div>Telefone do cliente: <b>{dados.cliente.telefone || '—'}</b></div>
            <div>Estepe: <b>{dados.ficha.checklist.estepe ? 'Sim' : 'Não'}</b> · Macaco: <b>{dados.ficha.checklist.macaco ? 'Sim' : 'Não'}</b></div>
            <div>Triângulo: <b>{dados.ficha.checklist.triangulo ? 'Sim' : 'Não'}</b> · Documento: <b>{dados.ficha.checklist.documento ? 'Sim' : 'Não'}</b></div>
            <div className="sm:col-span-2">Objetos deixados: <b>{dados.ficha.objetos || 'nenhum'}</b></div>
          </div>
          <SeletorCombustivel valor={dados.ficha.combustivel} somenteLeitura />
          <MapaAvarias tipoVeiculo={dados.veiculo.tipo} avarias={dados.ficha.avarias} somenteLeitura />
          <Fotos fotos={dados.ficha.fotos} somenteLeitura />
          <p className="text-sm text-zinc-500">
            Link de acompanhamento do cliente:{' '}
            <a className="text-destaque-600 underline" href={linkAcompanhamento(dados.codigo)} target="_blank">
              {linkAcompanhamento(dados.codigo)}
            </a>
          </p>
        </div>
      </details>
    </div>
  )
}

/** Mostra o tempo trabalhado; quando está rodando, atualiza a cada segundo */
function Cronometro({ dados }: { dados: DadosExecucao }) {
  const agora = useAgora(1000)
  const rodando = !!dados.trabalhandoDesde
  const total = dados.tempoTrabalhadoMs + (rodando ? agora - dados.trabalhandoDesde! : 0)
  if (!dados.temOS && dados.etapa !== 'em_servico') return null
  return (
    <div className={`cartao flex items-center justify-between gap-4 p-4 ${rodando ? 'border-orange-400 bg-orange-50 dark:bg-orange-950/30' : ''}`}>
      <div>
        <div className="text-sm text-zinc-500">Tempo trabalhado</div>
        <div className="text-xs">
          {rodando ? <span className="font-semibold text-orange-600">● Cronômetro rodando</span> : <span className="text-zinc-400">⏸ Parado</span>}
        </div>
      </div>
      <div className={`font-mono text-4xl font-bold tabular-nums sm:text-5xl ${rodando ? 'text-orange-600' : 'text-zinc-500'}`}>
        {cronometro(total)}
      </div>
    </div>
  )
}

type PropsSecao = { dados: DadosExecucao; podeEditar: boolean; tentar: (fn: () => Promise<unknown>) => Promise<void> }

function ServicosFeitos({ dados, podeEditar, tentar }: PropsSecao) {
  const catalogo = useDados(listarServicosParaMecanico) ?? []
  const [busca, setBusca] = useState('')
  const [livre, setLivre] = useState('')
  const [abrirCatalogo, setAbrirCatalogo] = useState(false)
  const filtrados = useMemo(
    () => catalogo.filter((s) => s.nome.toLowerCase().includes(busca.toLowerCase())),
    [catalogo, busca],
  )

  return (
    <Secao titulo={`Serviços realizados (${dados.servicos.length})`} icone="🛠️">
      {dados.servicos.length === 0 ? (
        <p className="mb-3 text-sm text-zinc-400">Nenhum serviço registrado ainda.</p>
      ) : (
        <ul className="mb-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {dados.servicos.map((s) => (
            <li key={s.id} className="flex items-center gap-2 py-2">
              <span className="text-emerald-600">✔</span>
              <span className="flex-1">{s.descricao}</span>
              {podeEditar && (
                <button className="btn-secundario px-3 py-1 text-sm" onClick={() => tentar(() => removerServicoExecucao(s.id))}>
                  Remover
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {podeEditar && (
        <div className="space-y-3">
          <button className="btn-primario btn-grande w-full" onClick={() => setAbrirCatalogo(!abrirCatalogo)}>
            {abrirCatalogo ? 'Fechar catálogo' : '＋ Adicionar serviço do catálogo'}
          </button>
          {abrirCatalogo && (
            <div className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
              <input className="campo" placeholder="🔎 Buscar serviço…" value={busca} onChange={(e) => setBusca(e.target.value)} />
              <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
                {filtrados.map((s) => (
                  <button key={s.id} className="btn-secundario min-h-12 justify-between text-left"
                    onClick={() => tentar(() => adicionarServicoExecucao(dados.cartaoId, { catalogoId: s.id }))}>
                    <span>{s.nome}</span>
                    <span className="text-xs text-zinc-400">~{s.tempoEstimadoMin} min</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <form className="flex gap-2" onSubmit={(e) => {
            e.preventDefault()
            if (!livre.trim()) return
            tentar(() => adicionarServicoExecucao(dados.cartaoId, { descricao: livre })).then(() => setLivre(''))
          }}>
            <input className="campo" placeholder="Ou descreva um serviço livre…" value={livre} onChange={(e) => setLivre(e.target.value)} />
            <button className="btn-secundario" disabled={!livre.trim()}>Adicionar</button>
          </form>
        </div>
      )}
    </Secao>
  )
}

function PecasUsadas({ dados, podeEditar, tentar }: PropsSecao) {
  const estoque = useDados(listarPecasParaMecanico) ?? []
  const [busca, setBusca] = useState('')
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const [qtd, setQtd] = useState(1)
  const filtradas = estoque.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()))
  const pecaEscolhida = estoque.find((p) => p.id === escolhida)

  async function adicionar() {
    if (!escolhida) return
    await tentar(() => adicionarPecaExecucao(dados.cartaoId, escolhida, qtd))
    setEscolhida(null)
    setQtd(1)
    setBusca('')
  }

  return (
    <Secao titulo={`Peças usadas (${dados.pecas.length})`} icone="🔩">
      {dados.pecas.length === 0 ? (
        <p className="mb-3 text-sm text-zinc-400">Nenhuma peça usada ainda.</p>
      ) : (
        <ul className="mb-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {dados.pecas.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2">
              <span className="selo bg-zinc-200 text-base dark:bg-zinc-700">{p.quantidade}×</span>
              <span className="flex-1">{p.nome}</span>
              {podeEditar && (
                <button className="btn-secundario px-3 py-1 text-sm" title="Devolve a peça ao estoque"
                  onClick={() => tentar(() => removerPecaExecucao(p.id))}>
                  Devolver
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {podeEditar && (
        <div className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
          <p className="text-sm font-medium">Pegar peça do estoque <span className="text-zinc-400">(o estoque baixa sozinho)</span></p>
          {!pecaEscolhida ? (
            <>
              <input className="campo" placeholder="🔎 Buscar peça…" value={busca} onChange={(e) => setBusca(e.target.value)} />
              <div className="grid max-h-64 gap-1 overflow-y-auto">
                {filtradas.map((p) => (
                  <button key={p.id} disabled={p.quantidade <= 0} onClick={() => setEscolhida(p.id)}
                    className="btn-secundario min-h-11 justify-between text-left">
                    <span>{p.nome}</span>
                    <span className={`text-sm ${p.quantidade <= 0 ? 'text-red-500' : 'text-zinc-400'}`}>
                      {p.quantidade <= 0 ? 'sem estoque' : `${p.quantidade} em estoque`}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-lg font-semibold">{pecaEscolhida.nome}</p>
              {/* Seletor de quantidade com botões grandes (pouca digitação) */}
              <div className="flex items-center justify-center gap-4">
                <button className="btn-secundario h-14 w-14 text-2xl" onClick={() => setQtd(Math.max(1, qtd - 1))}>−</button>
                <span className="w-16 text-center text-4xl font-bold">{qtd}</span>
                <button className="btn-secundario h-14 w-14 text-2xl" onClick={() => setQtd(Math.min(pecaEscolhida.quantidade, qtd + 1))}>＋</button>
              </div>
              <p className="text-center text-sm text-zinc-500">{pecaEscolhida.quantidade} disponíveis</p>
              <div className="flex gap-2">
                <button className="btn-primario btn-grande flex-1" onClick={adicionar}>Usar {qtd} peça(s)</button>
                <button className="btn-secundario" onClick={() => { setEscolhida(null); setQtd(1) }}>Cancelar</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Secao>
  )
}

function Observacoes({ dados, podeEditar, tentar }: PropsSecao) {
  const [texto, setTexto] = useState(dados.observacoes)
  const [salvo, setSalvo] = useState(true)
  // Se a observação mudar no banco (outra tela), atualiza aqui
  useEffect(() => { setTexto(dados.observacoes); setSalvo(true) }, [dados.observacoes])

  return (
    <Secao titulo="Observações do mecânico" icone="🗒️">
      <textarea className="campo min-h-24" disabled={!podeEditar} value={texto}
        placeholder="Ex.: cliente precisa trocar pneus em breve…"
        onChange={(e) => { setTexto(e.target.value); setSalvo(false) }} />
      {podeEditar && (
        <button className="btn-secundario mt-2" disabled={salvo}
          onClick={() => tentar(() => salvarObservacoesExecucao(dados.cartaoId, texto)).then(() => setSalvo(true))}>
          {salvo ? '✓ Salvo' : 'Salvar observações'}
        </button>
      )}
    </Secao>
  )
}
