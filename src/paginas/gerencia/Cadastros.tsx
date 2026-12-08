// =====================================================================
// CADASTROS (gerência): usuários, catálogo, peças/estoque, oficina
// =====================================================================
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  carregarDadosExemplo, excluirPeca, excluirServicoCatalogo, listarPecas, listarServicosCatalogo,
  listarUsuarios, obterOficina, salvarOficina, salvarPeca, salvarServicoCatalogo, salvarUsuario, useDados,
  type Oficina, type Peca, type Perfil, type ServicoCatalogo,
} from '../../data'
import { NOME_PERFIL } from '../../contextos/AuthContexto'
import { Carregando } from '../../componentes/RotaProtegida'
import { MensagemErro, Secao } from '../../componentes/ui'
import CampoDinheiro from '../../componentes/CampoDinheiro'
import { comprimirImagem } from '../../utils/imagem'
import { dinheiro } from '../../utils/formatar'

const ABAS = [
  { id: 'usuarios', rotulo: '👥 Usuários' },
  { id: 'servicos', rotulo: '🛠️ Serviços' },
  { id: 'pecas', rotulo: '🔩 Peças e estoque' },
  { id: 'oficina', rotulo: '🏢 Oficina' },
]

export default function Cadastros() {
  const [params, setParams] = useSearchParams()
  const aba = params.get('aba') ?? 'usuarios'
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="titulo-pagina">🗂️ Cadastros</h1>
      <div className="flex flex-wrap gap-2">
        {ABAS.map((a) => (
          <button key={a.id} onClick={() => setParams({ aba: a.id })}
            className={`btn ${aba === a.id ? 'bg-destaque-500 text-white' : 'btn-secundario'}`}>{a.rotulo}</button>
        ))}
      </div>
      {aba === 'usuarios' && <Usuarios />}
      {aba === 'servicos' && <Servicos />}
      {aba === 'pecas' && <Pecas />}
      {aba === 'oficina' && <DadosOficina />}
    </div>
  )
}

// ---------------------------------------------------------------------
function Usuarios() {
  const usuarios = useDados(listarUsuarios)
  const vazio = { id: undefined as number | undefined, login: '', nome: '', perfil: 'mecanico' as Perfil, senha: '', ativo: true }
  const [form, setForm] = useState(vazio)
  const [erro, setErro] = useState('')

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    try { await salvarUsuario(form); setForm(vazio) } catch (err) { setErro((err as Error).message) }
  }

  if (!usuarios) return <Carregando />
  return (
    <div className="grid gap-4 md:grid-cols-5">
      <Secao titulo={form.id ? 'Editar usuário' : 'Novo usuário'} className="md:col-span-2">
        <form onSubmit={salvar} className="space-y-3">
          <MensagemErro texto={erro} />
          <div><label className="rotulo">Nome</label><input className="campo" required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
          <div><label className="rotulo">Login</label><input className="campo" required autoCapitalize="none" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} /></div>
          <div>
            <label className="rotulo">Perfil</label>
            <select className="campo" value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value as Perfil })}>
              {(Object.keys(NOME_PERFIL) as Perfil[]).map((p) => <option key={p} value={p}>{NOME_PERFIL[p]}</option>)}
            </select>
          </div>
          <div>
            <label className="rotulo">Senha {form.id && '(deixe vazio para manter)'}</label>
            <input className="campo" type="password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} /> Ativo</label>
          <div className="flex gap-2">
            <button className="btn-primario flex-1">Salvar</button>
            {form.id && <button type="button" className="btn-secundario" onClick={() => setForm(vazio)}>Cancelar</button>}
          </div>
        </form>
      </Secao>
      <Secao titulo={`Usuários (${usuarios.length})`} className="md:col-span-3">
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {usuarios.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2">
              <div className="flex-1">
                <div className="font-medium">{u.nome} {!u.ativo && <span className="selo bg-zinc-200 dark:bg-zinc-700">inativo</span>}</div>
                <div className="text-sm text-zinc-500">{u.login} · {NOME_PERFIL[u.perfil]}</div>
              </div>
              <button className="btn-secundario px-3 py-1 text-sm" onClick={() => setForm({ ...u, senha: '' })}>Editar</button>
            </li>
          ))}
        </ul>
      </Secao>
    </div>
  )
}

// ---------------------------------------------------------------------
function Servicos() {
  const servicos = useDados(listarServicosCatalogo)
  const vazio: ServicoCatalogo = { nome: '', tempoEstimadoMin: 60, preco: 0 }
  const [form, setForm] = useState<ServicoCatalogo>(vazio)
  const [erro, setErro] = useState('')

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    try { await salvarServicoCatalogo(form); setForm(vazio) } catch (err) { setErro((err as Error).message) }
  }

  if (!servicos) return <Carregando />
  return (
    <div className="grid gap-4 md:grid-cols-5">
      <Secao titulo={form.id ? 'Editar serviço' : 'Novo serviço'} className="md:col-span-2">
        <form onSubmit={salvar} className="space-y-3">
          <MensagemErro texto={erro} />
          <div><label className="rotulo">Nome</label><input className="campo" required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
          <div>
            <label className="rotulo">Tempo estimado (minutos)</label>
            <input className="campo" inputMode="numeric" value={form.tempoEstimadoMin}
              onChange={(e) => setForm({ ...form, tempoEstimadoMin: Number(e.target.value.replace(/\D/g, '')) })} />
          </div>
          <div><label className="rotulo">Preço</label><CampoDinheiro valor={form.preco} aoSalvar={(n) => setForm((f) => ({ ...f, preco: n }))} /></div>
          <div className="flex gap-2">
            <button className="btn-primario flex-1">Salvar</button>
            {form.id && <button type="button" className="btn-secundario" onClick={() => setForm(vazio)}>Cancelar</button>}
          </div>
        </form>
      </Secao>
      <Secao titulo={`Catálogo (${servicos.length})`} className="md:col-span-3">
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {servicos.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2">
              <div className="flex-1">
                <div className="font-medium">{s.nome}</div>
                <div className="text-sm text-zinc-500">~{s.tempoEstimadoMin} min</div>
              </div>
              <span className="font-semibold tabular-nums">{dinheiro(s.preco)}</span>
              <button className="btn-secundario px-3 py-1 text-sm" onClick={() => setForm(s)}>Editar</button>
              <button className="btn-secundario px-2 py-1 text-sm" title="Excluir"
                onClick={() => confirm(`Excluir "${s.nome}"?`) && excluirServicoCatalogo(s.id!)}>✕</button>
            </li>
          ))}
        </ul>
      </Secao>
    </div>
  )
}

// ---------------------------------------------------------------------
function Pecas() {
  const pecas = useDados(listarPecas)
  const vazio: Peca = { nome: '', quantidade: 0, minimo: 1, custo: 0, venda: 0 }
  const [form, setForm] = useState<Peca>(vazio)
  const [erro, setErro] = useState('')

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    try { await salvarPeca(form); setForm(vazio) } catch (err) { setErro((err as Error).message) }
  }

  if (!pecas) return <Carregando />
  const baixas = pecas.filter((p) => p.quantidade <= p.minimo).length
  const numero = (campo: 'quantidade' | 'minimo') => (
    <input className="campo" inputMode="numeric" value={form[campo]}
      onChange={(e) => setForm({ ...form, [campo]: Number(e.target.value.replace(/\D/g, '')) })} />
  )

  return (
    <div className="space-y-4">
      <Secao titulo={form.id ? 'Editar peça' : 'Nova peça'}>
        <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <div className="sm:col-span-2"><label className="rotulo">Nome</label><input className="campo" required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
          <div><label className="rotulo">Quantidade</label>{numero('quantidade')}</div>
          <div><label className="rotulo">Estoque mínimo</label>{numero('minimo')}</div>
          <div><label className="rotulo">Preço de custo</label><CampoDinheiro valor={form.custo} aoSalvar={(n) => setForm((f) => ({ ...f, custo: n }))} /></div>
          <div><label className="rotulo">Preço de venda</label><CampoDinheiro valor={form.venda} aoSalvar={(n) => setForm((f) => ({ ...f, venda: n }))} /></div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
            <button className="btn-primario">Salvar peça</button>
            {form.id && <button type="button" className="btn-secundario" onClick={() => setForm(vazio)}>Cancelar</button>}
            <MensagemErro texto={erro} />
          </div>
        </form>
      </Secao>

      <Secao titulo={`Estoque (${pecas.length} peças)`}
        acoes={baixas > 0 && <span className="selo bg-red-600 text-white">⚠ {baixas} abaixo do mínimo</span>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500">
              <tr><th className="p-2">Peça</th><th className="p-2 text-right">Qtd</th><th className="p-2 text-right">Mín.</th>
                <th className="p-2 text-right">Custo</th><th className="p-2 text-right">Venda</th><th className="p-2" /></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {pecas.map((p) => {
                const baixa = p.quantidade <= p.minimo
                return (
                  <tr key={p.id} className={baixa ? 'bg-red-50 dark:bg-red-950/30' : ''}>
                    <td className="p-2">{baixa && '⚠️ '}{p.nome}</td>
                    <td className={`p-2 text-right font-semibold tabular-nums ${baixa ? 'text-red-600' : ''}`}>{p.quantidade}</td>
                    <td className="p-2 text-right tabular-nums text-zinc-500">{p.minimo}</td>
                    <td className="p-2 text-right tabular-nums">{dinheiro(p.custo)}</td>
                    <td className="p-2 text-right tabular-nums">{dinheiro(p.venda)}</td>
                    <td className="whitespace-nowrap p-2 text-right">
                      <button className="btn-secundario px-3 py-1 text-sm" onClick={() => { setForm(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Editar</button>{' '}
                      <button className="btn-secundario px-2 py-1 text-sm" title="Excluir" onClick={() => confirm(`Excluir "${p.nome}"?`) && excluirPeca(p.id!)}>✕</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Secao>
    </div>
  )
}

// ---------------------------------------------------------------------
function DadosOficina() {
  const oficina = useDados(obterOficina)
  const [form, setForm] = useState<Oficina | null>(null)
  const [salvo, setSalvo] = useState(false)
  useEffect(() => { if (oficina && !form) setForm(oficina) }, [oficina, form])

  if (!form) return <Carregando />
  const campo = (k: 'nome' | 'cnpj' | 'endereco' | 'telefone', rotulo: string) => (
    <div><label className="rotulo">{rotulo}</label>
      <input className="campo" value={form[k]} onChange={(e) => { setForm({ ...form, [k]: e.target.value }); setSalvo(false) }} /></div>
  )

  async function aoEscolherLogo(arq: File | undefined) {
    if (!arq) return
    setForm({ ...form!, logo: await comprimirImagem(arq, 300, 0.85) })
    setSalvo(false)
  }

  return (
    <div className="space-y-4">
      <Secao titulo="Dados da oficina (aparecem na OS impressa)">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); await salvarOficina(form); setSalvo(true) }}>
          {campo('nome', 'Nome da oficina')}
          {campo('cnpj', 'CNPJ')}
          {campo('endereco', 'Endereço')}
          {campo('telefone', 'Telefone')}
          <div className="sm:col-span-2">
            <label className="rotulo">Logo</label>
            <div className="flex items-center gap-3">
              {form.logo
                ? <img src={form.logo} alt="Logo" className="h-16 w-16 rounded-lg border object-contain" />
                : <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-zinc-200 text-2xl dark:bg-zinc-800">🏢</div>}
              <input type="file" accept="image/*" onChange={(e) => aoEscolherLogo(e.target.files?.[0])} />
              {form.logo && <button type="button" className="btn-secundario text-sm" onClick={() => setForm({ ...form, logo: null })}>Remover</button>}
            </div>
          </div>
          <div className="sm:col-span-2"><button className="btn-primario">{salvo ? '✓ Salvo' : 'Salvar dados da oficina'}</button></div>
        </form>
      </Secao>

      <Secao titulo="Dados de exemplo" icone="🧪">
        <p className="mb-3 text-sm text-zinc-500">
          Apaga TODOS os dados atuais (menos os usuários) e carrega novamente os veículos, OS, catálogo e estoque de demonstração.
        </p>
        <button className="btn-perigo" onClick={async () => {
          if (!confirm('Tem certeza? Todos os dados atuais serão apagados.')) return
          try {
            await carregarDadosExemplo()
            alert('Dados de exemplo carregados!')
          } catch (e) {
            alert((e as Error).message)
          }
        }}>Carregar dados de exemplo</button>
      </Secao>
    </div>
  )
}
