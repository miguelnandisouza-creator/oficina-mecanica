// =====================================================================
// DETALHE DA OS (financeiro): completa os valores e recebe o pagamento
// =====================================================================
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  adicionarServicoNaOS, alterarPrecoPeca, alterarPrecoServico, atualizarValoresOS, linkAcompanhamento,
  marcarComoPaga, NOME_ETAPA, NOME_FORMA_PAGAMENTO, NOME_STATUS_OS, obterOficina, obterOrdemCompleta,
  removerServicoDaOS, useDados, type FormaPagamento,
} from '../../data'
import { Carregando } from '../../componentes/RotaProtegida'
import { MensagemErro, Secao, Vazio } from '../../componentes/ui'
import CampoDinheiro from '../../componentes/CampoDinheiro'
import CompartilharLink from '../../componentes/CompartilharLink'
import Fotos from '../../componentes/Fotos'
import { IconeVeiculo } from '../../componentes/Veiculo'
import { COR_STATUS } from './ListaOS'
import { dataHora, dinheiro, duracao, lerNumero, placa } from '../../utils/formatar'

const FORMAS: { forma: FormaPagamento; icone: string }[] = [
  { forma: 'pix', icone: '⚡' }, { forma: 'dinheiro', icone: '💵' },
  { forma: 'cartao', icone: '💳' }, { forma: 'boleto', icone: '🧾' },
]

export default function DetalheOS() {
  const osId = Number(useParams().id)
  const dados = useDados(() => obterOrdemCompleta(osId), [osId])
  const oficina = useDados(obterOficina)
  const [erro, setErro] = useState('')
  const [novoServico, setNovoServico] = useState('')
  const [novoPreco, setNovoPreco] = useState('')
  const [obs, setObs] = useState('')

  useEffect(() => { if (dados) setObs(dados.os.observacoesFinanceiro) }, [dados?.os.observacoesFinanceiro])

  if (dados === undefined) return <Carregando />
  if (dados === null) return <Vazio texto="OS não encontrada." icone="🤷" />

  const { os, cartao, veiculo, cliente, ficha, servicos, pecas, totais } = dados
  const paga = os.status === 'paga'

  async function tentar(fn: () => Promise<unknown>) {
    setErro('')
    try { await fn() } catch (e) { setErro((e as Error).message) }
  }

  async function pagar() {
    if (!os.formaPagamento) { setErro('Escolha a forma de pagamento.'); return }
    if (!confirm(`Confirmar o recebimento de ${dinheiro(totais.total)} via ${NOME_FORMA_PAGAMENTO[os.formaPagamento]}?`)) return
    await tentar(() => marcarComoPaga(osId, os.formaPagamento!))
  }

  const link = linkAcompanhamento(cartao.codigo)
  const mensagemWhats =
    `Olá, ${cliente?.nome.split(' ')[0] ?? ''}! Aqui é da ${oficina?.nome ?? 'oficina'}. ` +
    (cartao.etapa === 'aguardando_aprovacao'
      ? `O orçamento do seu veículo ${placa(veiculo?.placa ?? '')} está pronto: ${dinheiro(totais.total)}. Veja os detalhes e aprove pelo link: ${link}`
      : `Acompanhe o serviço do seu veículo ${placa(veiculo?.placa ?? '')} por este link: ${link}`)

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link to="/financeiro" className="text-sm text-zinc-500 hover:text-destaque-500">← Ordens de serviço</Link>

      {/* ---------- Cabeçalho ---------- */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="titulo-pagina">OS #{os.numero}</h1>
        <span className={`selo text-sm ${COR_STATUS[os.status]}`}>{NOME_STATUS_OS[os.status]}</span>
        <span className="selo bg-zinc-200 text-sm dark:bg-zinc-800">Etapa: {NOME_ETAPA[cartao.etapa]}</span>
        <a href={`/financeiro/os/${os.id}/imprimir`} target="_blank" className="btn-secundario ml-auto">🖨️ Imprimir / PDF</a>
      </div>
      <MensagemErro texto={erro} />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* ===== Coluna principal ===== */}
        <div className="space-y-4 lg:col-span-2">
          <Secao titulo="Cliente e veículo" icone="🚗">
            <div className="flex items-start gap-3">
              <IconeVeiculo tipo={veiculo?.tipo ?? 'carro'} className="text-4xl" />
              <div className="grid flex-1 gap-1 text-sm sm:grid-cols-2">
                <div><b className="font-mono text-lg">{placa(veiculo?.placa ?? '')}</b></div>
                <div>{veiculo?.marca} {veiculo?.modelo} {veiculo?.ano} · {veiculo?.cor}</div>
                <div>👤 {cliente?.nome}</div>
                <div>📞 {cliente?.telefone || '—'}</div>
                <div>🔧 Mecânico: {dados.mecanico}</div>
                <div>⏱ Tempo trabalhado: {duracao(os.tempoTrabalhadoMs) === 'agora' ? '—' : duracao(os.tempoTrabalhadoMs)}</div>
                <div>Abertura: {dataHora(os.criadaEm)}</div>
                {os.pagaEm && <div>Pagamento: {dataHora(os.pagaEm)}</div>}
              </div>
            </div>
            <div className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-800/50">
              <b>Reclamação:</b> {ficha?.reclamacao || '—'}
              {os.observacoesMecanico && <div className="mt-1"><b>Obs. do mecânico:</b> {os.observacoesMecanico}</div>}
            </div>
          </Secao>

          {/* ---------- Serviços ---------- */}
          <Secao titulo="Serviços" icone="🛠️">
            {servicos.length === 0 && <p className="mb-2 text-sm text-zinc-400">Nenhum serviço registrado.</p>}
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {servicos.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="min-w-40 flex-1">{s.descricao}</span>
                  <CampoDinheiro className="w-36" valor={s.preco} desabilitado={paga}
                    aoSalvar={(n) => tentar(() => alterarPrecoServico(s.id!, n))} />
                  {!paga && (
                    <button className="btn-secundario px-2 py-1 text-sm" title="Remover"
                      onClick={() => confirm('Remover este serviço da OS?') && tentar(() => removerServicoDaOS(s.id!))}>✕</button>
                  )}
                </li>
              ))}
            </ul>
            {!paga && (
              <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => {
                e.preventDefault()
                if (!novoServico.trim()) return
                tentar(() => adicionarServicoNaOS(osId, novoServico.trim(), lerNumero(novoPreco)))
                  .then(() => { setNovoServico(''); setNovoPreco('') })
              }}>
                <input className="campo min-w-40 flex-1" placeholder="Serviço avulso" value={novoServico} onChange={(e) => setNovoServico(e.target.value)} />
                <input className="campo w-32" placeholder="R$ 0,00" inputMode="decimal" value={novoPreco} onChange={(e) => setNovoPreco(e.target.value)} />
                <button className="btn-secundario" disabled={!novoServico.trim()}>Adicionar</button>
              </form>
            )}
          </Secao>

          {/* ---------- Peças ---------- */}
          <Secao titulo="Peças" icone="🔩">
            {pecas.length === 0 ? <p className="text-sm text-zinc-400">Nenhuma peça usada.</p> : (
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {pecas.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="selo bg-zinc-200 dark:bg-zinc-700">{p.quantidade}×</span>
                    <span className="min-w-40 flex-1">{p.nome}</span>
                    <CampoDinheiro className="w-36" valor={p.precoUnitario} desabilitado={paga}
                      aoSalvar={(n) => tentar(() => alterarPrecoPeca(p.id!, n))} />
                    <span className="w-28 text-right font-semibold tabular-nums">{dinheiro(p.quantidade * p.precoUnitario)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Secao>

          {(os.fotosAntes.length > 0 || os.fotosDepois.length > 0) && (
            <Secao titulo="Fotos do serviço" icone="📷">
              <p className="mb-1 text-sm font-medium">Antes</p>
              <Fotos fotos={os.fotosAntes} somenteLeitura />
              <p className="mb-1 mt-3 text-sm font-medium">Depois</p>
              <Fotos fotos={os.fotosDepois} somenteLeitura />
            </Secao>
          )}
        </div>

        {/* ===== Coluna lateral: totais e pagamento ===== */}
        <div className="space-y-4">
          <Secao titulo="Valores" icone="🧮">
            <div className="space-y-3">
              <div>
                <label className="rotulo">Mão de obra</label>
                <CampoDinheiro valor={os.maoDeObra} desabilitado={paga} aoSalvar={(n) => tentar(() => atualizarValoresOS(osId, { maoDeObra: n }))} />
              </div>
              <div>
                <label className="rotulo">Desconto</label>
                <CampoDinheiro valor={os.desconto} desabilitado={paga} aoSalvar={(n) => tentar(() => atualizarValoresOS(osId, { desconto: n }))} />
              </div>
              <dl className="space-y-1 border-t border-zinc-200 pt-3 text-sm dark:border-zinc-800">
                <div className="flex justify-between"><dt>Serviços</dt><dd className="tabular-nums">{dinheiro(totais.servicos)}</dd></div>
                <div className="flex justify-between"><dt>Peças</dt><dd className="tabular-nums">{dinheiro(totais.pecas)}</dd></div>
                <div className="flex justify-between"><dt>Mão de obra</dt><dd className="tabular-nums">{dinheiro(totais.maoDeObra)}</dd></div>
                <div className="flex justify-between text-red-600"><dt>Desconto</dt><dd className="tabular-nums">− {dinheiro(totais.desconto)}</dd></div>
                <div className="flex justify-between border-t border-zinc-200 pt-2 text-xl font-bold dark:border-zinc-800">
                  <dt>Total</dt><dd className="tabular-nums text-destaque-600">{dinheiro(totais.total)}</dd>
                </div>
              </dl>
            </div>
          </Secao>

          <Secao titulo="Pagamento" icone="💳">
            <div className="grid grid-cols-2 gap-2">
              {FORMAS.map((f) => (
                <button key={f.forma} disabled={paga}
                  onClick={() => tentar(() => atualizarValoresOS(osId, { formaPagamento: f.forma }))}
                  className={`btn min-h-12 ${os.formaPagamento === f.forma ? 'bg-destaque-500 text-white' : 'btn-secundario'}`}>
                  {f.icone} {NOME_FORMA_PAGAMENTO[f.forma]}
                </button>
              ))}
            </div>
            {paga ? (
              <p className="mt-3 rounded-lg bg-emerald-100 p-3 text-center font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                ✅ Paga em {dataHora(os.pagaEm!)}
              </p>
            ) : (
              <button className="btn-sucesso btn-grande mt-3 w-full" onClick={pagar}>✔ Marcar como paga</button>
            )}
            <label className="rotulo mt-4">Observações do financeiro</label>
            <textarea className="campo min-h-20" disabled={paga} value={obs} onChange={(e) => setObs(e.target.value)}
              onBlur={() => obs !== os.observacoesFinanceiro && tentar(() => atualizarValoresOS(osId, { observacoesFinanceiro: obs }))} />
          </Secao>

          <Secao titulo="Orçamento / acompanhamento" icone="🔗">
            <p className="mb-2 text-sm text-zinc-500">
              {cartao.etapa === 'aguardando_aprovacao'
                ? 'O cliente vê o orçamento neste link e pode aprovar ou recusar.'
                : 'O cliente acompanha a etapa do veículo por este link.'}
              {cartao.orcamento && <> Situação do orçamento: <b>{cartao.orcamento}</b>.</>}
            </p>
            <CompartilharLink link={link} telefone={cliente?.telefone ?? ''} mensagem={mensagemWhats} />
          </Secao>
        </div>
      </div>
    </div>
  )
}
