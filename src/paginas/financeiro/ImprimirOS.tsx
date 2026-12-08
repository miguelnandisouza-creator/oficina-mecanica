// Layout de impressão da OS (A4). Em "Imprimir", escolha "Salvar como PDF".
import { useParams } from 'react-router-dom'
import { NOME_FORMA_PAGAMENTO, NOME_STATUS_OS, obterOficina, obterOrdemCompleta, useDados } from '../../data'
import { Carregando } from '../../componentes/RotaProtegida'
import { INFO_AVARIA } from '../../componentes/MapaAvarias'
import { TIPOS_VEICULO } from '../../componentes/Veiculo'
import { data, dataHora, dinheiro, duracao, placa } from '../../utils/formatar'

const COMBUSTIVEL = ['Vazio', '1/4', '1/2', '3/4', 'Cheio']

export default function ImprimirOS() {
  const osId = Number(useParams().id)
  const dados = useDados(() => obterOrdemCompleta(osId), [osId])
  const oficina = useDados(obterOficina)

  if (dados === undefined || !oficina) return <Carregando />
  if (dados === null) return <p className="p-8">OS não encontrada.</p>

  const { os, veiculo, cliente, ficha, servicos, pecas, totais } = dados

  return (
    // "light" força cores claras mesmo se o sistema estiver no tema escuro
    <div className="min-h-screen bg-zinc-200 py-6 print:bg-white print:py-0">
      <div className="nao-imprimir mx-auto mb-4 flex max-w-[210mm] gap-2 px-2">
        <button className="btn-primario" onClick={() => window.print()}>🖨️ Imprimir / Salvar PDF</button>
        <button className="btn-secundario" onClick={() => window.close()}>Fechar</button>
      </div>

      <article className="mx-auto max-w-[210mm] bg-white p-[12mm] text-[12px] leading-snug text-zinc-900 shadow-lg print:max-w-none print:p-0 print:shadow-none">
        {/* ----- Cabeçalho da oficina ----- */}
        <header className="flex items-start gap-4 border-b-4 border-orange-500 pb-3">
          {oficina.logo
            ? <img src={oficina.logo} alt="Logo" className="h-16 w-16 object-contain" />
            : <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-orange-500 text-3xl text-white">🔧</div>}
          <div className="flex-1">
            <h1 className="text-xl font-bold">{oficina.nome}</h1>
            {oficina.cnpj && <p>CNPJ: {oficina.cnpj}</p>}
            {oficina.endereco && <p>{oficina.endereco}</p>}
            {oficina.telefone && <p>Telefone: {oficina.telefone}</p>}
          </div>
          <div className="text-right">
            <p className="text-xs uppercase text-zinc-500">Ordem de serviço</p>
            <p className="text-2xl font-bold text-orange-600">Nº {os.numero}</p>
            <p>Abertura: {data(os.criadaEm)}</p>
            <p className="font-semibold">{NOME_STATUS_OS[os.status]}</p>
          </div>
        </header>

        {/* ----- Cliente e veículo ----- */}
        <section className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded border border-zinc-300 p-2">
            <h2 className="mb-1 font-bold uppercase text-zinc-500">Cliente</h2>
            <p className="font-semibold">{cliente?.nome}</p>
            <p>Telefone: {cliente?.telefone || '—'}</p>
          </div>
          <div className="rounded border border-zinc-300 p-2">
            <h2 className="mb-1 font-bold uppercase text-zinc-500">Veículo</h2>
            <p className="font-semibold">
              {placa(veiculo?.placa ?? '')} · {TIPOS_VEICULO.find((t) => t.tipo === veiculo?.tipo)?.nome}
            </p>
            <p>{veiculo?.marca} {veiculo?.modelo} {veiculo?.ano} · {veiculo?.cor}</p>
            <p>Km: {ficha?.km.toLocaleString('pt-BR')} · Combustível: {COMBUSTIVEL[ficha?.combustivel ?? 0]}</p>
          </div>
        </section>

        <section className="mt-3 rounded border border-zinc-300 p-2">
          <p><b>Reclamação do cliente:</b> {ficha?.reclamacao || '—'}</p>
          {os.observacoesMecanico && <p><b>Observações técnicas:</b> {os.observacoesMecanico}</p>}
          <p className="text-zinc-600">
            Mecânico: {dados.mecanico} · Tempo de serviço: {os.tempoTrabalhadoMs ? duracao(os.tempoTrabalhadoMs) : '—'}
            {ficha && ficha.avarias.length > 0 && (
              <> · Avarias na entrada: {ficha.avarias.map((a, i) => `${i + 1}) ${INFO_AVARIA[a.tipo].nome}${a.obs ? ` (${a.obs})` : ''}`).join('; ')}</>
            )}
          </p>
        </section>

        {/* ----- Itens ----- */}
        <table className="mt-3 w-full border-collapse">
          <thead>
            <tr className="bg-zinc-100 text-left">
              <th className="border border-zinc-300 p-1.5">Descrição</th>
              <th className="w-14 border border-zinc-300 p-1.5 text-center">Qtd</th>
              <th className="w-24 border border-zinc-300 p-1.5 text-right">Unitário</th>
              <th className="w-24 border border-zinc-300 p-1.5 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {servicos.map((s) => (
              <tr key={`s${s.id}`}>
                <td className="border border-zinc-300 p-1.5">🛠 {s.descricao}</td>
                <td className="border border-zinc-300 p-1.5 text-center">1</td>
                <td className="border border-zinc-300 p-1.5 text-right">{dinheiro(s.preco)}</td>
                <td className="border border-zinc-300 p-1.5 text-right">{dinheiro(s.preco)}</td>
              </tr>
            ))}
            {pecas.map((p) => (
              <tr key={`p${p.id}`}>
                <td className="border border-zinc-300 p-1.5">🔩 {p.nome}</td>
                <td className="border border-zinc-300 p-1.5 text-center">{p.quantidade}</td>
                <td className="border border-zinc-300 p-1.5 text-right">{dinheiro(p.precoUnitario)}</td>
                <td className="border border-zinc-300 p-1.5 text-right">{dinheiro(p.quantidade * p.precoUnitario)}</td>
              </tr>
            ))}
            {servicos.length + pecas.length === 0 && (
              <tr><td colSpan={4} className="border border-zinc-300 p-2 text-center text-zinc-500">Sem itens</td></tr>
            )}
          </tbody>
        </table>

        {/* ----- Totais ----- */}
        <section className="mt-3 flex justify-end">
          <dl className="w-64 space-y-0.5">
            <div className="flex justify-between"><dt>Serviços</dt><dd>{dinheiro(totais.servicos)}</dd></div>
            <div className="flex justify-between"><dt>Peças</dt><dd>{dinheiro(totais.pecas)}</dd></div>
            <div className="flex justify-between"><dt>Mão de obra</dt><dd>{dinheiro(totais.maoDeObra)}</dd></div>
            {totais.desconto > 0 && <div className="flex justify-between"><dt>Desconto</dt><dd>− {dinheiro(totais.desconto)}</dd></div>}
            <div className="flex justify-between border-t-2 border-orange-500 pt-1 text-lg font-bold">
              <dt>TOTAL</dt><dd>{dinheiro(totais.total)}</dd>
            </div>
            {os.formaPagamento && <div className="flex justify-between text-zinc-600"><dt>Pagamento</dt><dd>{NOME_FORMA_PAGAMENTO[os.formaPagamento]}</dd></div>}
            {os.pagaEm && <div className="flex justify-between text-zinc-600"><dt>Pago em</dt><dd>{dataHora(os.pagaEm)}</dd></div>}
          </dl>
        </section>

        {os.observacoesFinanceiro && <p className="mt-2"><b>Observações:</b> {os.observacoesFinanceiro}</p>}

        {/* ----- Assinaturas ----- */}
        <section className="mt-10 grid grid-cols-2 gap-10 break-inside-avoid">
          <div className="text-center">
            <div className="flex h-16 items-end justify-center">
              {ficha?.assinatura && <img src={ficha.assinatura} alt="Assinatura do cliente" className="max-h-16" />}
            </div>
            <div className="border-t border-zinc-500 pt-1">{cliente?.nome}<br /><span className="text-zinc-500">Cliente</span></div>
          </div>
          <div className="text-center">
            <div className="h-16" />
            <div className="border-t border-zinc-500 pt-1">{oficina.nome}<br /><span className="text-zinc-500">Responsável</span></div>
          </div>
        </section>
        <p className="mt-6 text-center text-[10px] text-zinc-400">
          Documento gerado em {dataHora(Date.now())}. Garantia dos serviços conforme o Código de Defesa do Consumidor (90 dias).
        </p>
      </article>
    </div>
  )
}
