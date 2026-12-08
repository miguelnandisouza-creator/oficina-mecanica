// =====================================================================
// NOVA FICHA DE ENTRADA
// Ao salvar, o sistema cria sozinho o cartão na coluna "Entrada" do quadro.
// =====================================================================
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contextos/AuthContexto'
import {
  buscarVeiculoPorPlaca, criarFicha, listarMecanicos, normalizarPlaca, useDados, NOME_ETAPA,
  type Avaria, type Checklist, type PassagemAnterior, type TipoVeiculo,
} from '../../data'
import { TIPOS_VEICULO } from '../../componentes/Veiculo'
import SeletorCombustivel from '../../componentes/SeletorCombustivel'
import MapaAvarias from '../../componentes/MapaAvarias'
import Fotos from '../../componentes/Fotos'
import Assinatura from '../../componentes/Assinatura'
import { Alternador, MensagemErro, Secao } from '../../componentes/ui'
import { data, placa as formatarPlaca } from '../../utils/formatar'

const CHECKLIST_VAZIO: Checklist = { estepe: false, macaco: false, triangulo: false, documento: false }

export default function NovaFicha() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const mecanicos = useDados(listarMecanicos) ?? []

  // ---- Estado do formulário ----
  const [tipo, setTipo] = useState<TipoVeiculo>('carro')
  const [placa, setPlaca] = useState('')
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [ano, setAno] = useState('')
  const [cor, setCor] = useState('')
  const [km, setKm] = useState('')
  const [nomeCliente, setNomeCliente] = useState('')
  const [telefone, setTelefone] = useState('')
  const [mecanicoId, setMecanicoId] = useState<number>(usuario?.perfil === 'mecanico' ? usuario.id : 0)
  const [combustivel, setCombustivel] = useState(2)
  const [checklist, setChecklist] = useState<Checklist>(CHECKLIST_VAZIO)
  const [objetos, setObjetos] = useState('')
  const [reclamacao, setReclamacao] = useState('')
  const [avarias, setAvarias] = useState<Avaria[]>([])
  const [fotos, setFotos] = useState<string[]>([])
  const [assinatura, setAssinatura] = useState<string | null>(null)

  const [historico, setHistorico] = useState<PassagemAnterior[] | null>(null)
  const [encontrado, setEncontrado] = useState(false)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Se não for mecânico (ex.: gerente), sugere o primeiro mecânico da lista
  useEffect(() => {
    if (!mecanicoId && mecanicos.length) setMecanicoId(mecanicos[0].id)
  }, [mecanicos, mecanicoId])

  // ---- Ao digitar a placa: se o veículo já existe, preenche tudo sozinho ----
  useEffect(() => {
    const p = normalizarPlaca(placa)
    if (p.length !== 7) { setHistorico(null); setEncontrado(false); return }
    let cancelado = false
    buscarVeiculoPorPlaca(p).then((r) => {
      if (cancelado) return
      if (!r) { setHistorico(null); setEncontrado(false); return }
      setEncontrado(true)
      setTipo(r.veiculo.tipo)
      setMarca(r.veiculo.marca)
      setModelo(r.veiculo.modelo)
      setAno(r.veiculo.ano)
      setCor(r.veiculo.cor)
      setKm(String(r.veiculo.km))
      if (r.cliente) { setNomeCliente(r.cliente.nome); setTelefone(r.cliente.telefone) }
      setHistorico(r.passagens)
    })
    return () => { cancelado = true }
  }, [placa])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (!usuario) return
    if (!mecanicoId) { setErro('Escolha o mecânico responsável.'); return }
    if (!assinatura && !confirm('A ficha está sem a assinatura do cliente. Salvar mesmo assim?')) return
    setSalvando(true)
    try {
      const cartaoId = await criarFicha({
        cliente: { nome: nomeCliente, telefone },
        veiculo: { placa, tipo, marca, modelo, ano, cor, km: Number(km) || 0 },
        mecanicoId, criadaPor: usuario.id, combustivel, checklist, objetos, reclamacao,
        avarias, fotos, assinatura,
      })
      navegar(`/mecanico/veiculo/${cartaoId}`, { state: { mensagem: 'Ficha salva! O veículo entrou no quadro.' } })
    } catch (e) {
      setErro((e as Error).message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="mx-auto max-w-4xl space-y-4">
      <h1 className="titulo-pagina">📝 Nova ficha de entrada</h1>
      <MensagemErro texto={erro} />

      {/* ---------- Veículo ---------- */}
      <Secao titulo="Veículo" icone="🚗">
        <div className="mb-4 grid grid-cols-4 gap-2">
          {TIPOS_VEICULO.map((t) => (
            <button key={t.tipo} type="button" onClick={() => setTipo(t.tipo)}
              className={`btn min-h-16 flex-col gap-0 ${tipo === t.tipo ? 'bg-destaque-500 text-white' : 'btn-secundario'}`}>
              <span className="text-2xl">{t.icone}</span>
              <span className="text-xs sm:text-sm">{t.nome}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="rotulo">Placa *</label>
            <input className="campo text-xl font-bold uppercase tracking-widest" maxLength={8} required
              placeholder="ABC1D23" value={placa} onChange={(e) => setPlaca(e.target.value.toUpperCase())} />
            {encontrado && <p className="mt-1 text-sm text-emerald-600">✓ Veículo já cadastrado: dados preenchidos.</p>}
          </div>
          <div>
            <label className="rotulo">Marca</label>
            <input className="campo" value={marca} onChange={(e) => setMarca(e.target.value)} />
          </div>
          <div>
            <label className="rotulo">Modelo</label>
            <input className="campo" value={modelo} onChange={(e) => setModelo(e.target.value)} />
          </div>
          <div>
            <label className="rotulo">Ano</label>
            <input className="campo" inputMode="numeric" maxLength={4} value={ano} onChange={(e) => setAno(e.target.value)} />
          </div>
          <div>
            <label className="rotulo">Cor</label>
            <input className="campo" value={cor} onChange={(e) => setCor(e.target.value)} />
          </div>
          <div>
            <label className="rotulo">Km atual</label>
            <input className="campo" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value.replace(/\D/g, ''))} />
          </div>
        </div>

        {/* Histórico do veículo */}
        {historico && historico.length > 0 && (
          <div className="mt-4 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/50">
            <p className="mb-2 font-semibold">🕑 Histórico de {formatarPlaca(normalizarPlaca(placa))}: {historico.length} passagem(ns)</p>
            <ul className="max-h-48 space-y-2 overflow-y-auto text-sm">
              {historico.map((h) => (
                <li key={h.cartaoId} className="border-l-2 border-destaque-400 pl-2">
                  <span className="font-medium">{data(h.data)}</span>
                  {h.km > 0 && <span className="text-zinc-500"> · {h.km.toLocaleString('pt-BR')} km</span>}
                  <span className="text-zinc-500"> · {NOME_ETAPA[h.etapa]}</span>
                  <div className="text-zinc-600 dark:text-zinc-400">{h.reclamacao}</div>
                  {h.servicos.length > 0 && <div className="text-xs text-zinc-500">Serviços: {h.servicos.join(', ')}</div>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Secao>

      {/* ---------- Cliente ---------- */}
      <Secao titulo="Cliente" icone="👤">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="rotulo">Nome *</label>
            <input className="campo" required value={nomeCliente} onChange={(e) => setNomeCliente(e.target.value)} />
          </div>
          <div>
            <label className="rotulo">Telefone (WhatsApp)</label>
            <input className="campo" type="tel" inputMode="tel" placeholder="(11) 99999-9999"
              value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          </div>
        </div>
      </Secao>

      {/* ---------- Mecânico ---------- */}
      <Secao titulo="Mecânico responsável" icone="🧑‍🔧">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {mecanicos.map((m) => (
            <button key={m.id} type="button" onClick={() => setMecanicoId(m.id)}
              className={`btn min-h-12 ${mecanicoId === m.id ? 'bg-destaque-500 text-white' : 'btn-secundario'}`}>
              {m.nome}
            </button>
          ))}
        </div>
      </Secao>

      {/* ---------- Combustível e checklist ---------- */}
      <Secao titulo="Nível de combustível" icone="⛽">
        <SeletorCombustivel valor={combustivel} aoMudar={setCombustivel} />
      </Secao>

      <Secao titulo="Checklist de entrada" icone="✅">
        <div className="grid grid-cols-2 gap-2">
          <Alternador rotulo="Estepe" ligado={checklist.estepe} aoMudar={(v) => setChecklist({ ...checklist, estepe: v })} />
          <Alternador rotulo="Macaco" ligado={checklist.macaco} aoMudar={(v) => setChecklist({ ...checklist, macaco: v })} />
          <Alternador rotulo="Triângulo" ligado={checklist.triangulo} aoMudar={(v) => setChecklist({ ...checklist, triangulo: v })} />
          <Alternador rotulo="Documento" ligado={checklist.documento} aoMudar={(v) => setChecklist({ ...checklist, documento: v })} />
        </div>
        <label className="rotulo mt-4">Objetos deixados no veículo</label>
        <input className="campo" placeholder="Ex.: óculos no porta-luvas, cadeirinha…" value={objetos}
          onChange={(e) => setObjetos(e.target.value)} />
      </Secao>

      {/* ---------- Reclamação ---------- */}
      <Secao titulo="Reclamação do cliente" icone="💬">
        <textarea className="campo min-h-24" required placeholder="O que o cliente relatou?"
          value={reclamacao} onChange={(e) => setReclamacao(e.target.value)} />
      </Secao>

      {/* ---------- Avarias ---------- */}
      <Secao titulo="Mapa de avarias" icone="🩹">
        <MapaAvarias tipoVeiculo={tipo} avarias={avarias} aoMudar={setAvarias} />
      </Secao>

      {/* ---------- Fotos ---------- */}
      <Secao titulo="Fotos do veículo" icone="📷">
        <Fotos fotos={fotos} aoAdicionar={(f) => setFotos((l) => [...l, f])}
          aoRemover={(i) => setFotos((l) => l.filter((_, j) => j !== i))} />
      </Secao>

      {/* ---------- Assinatura ---------- */}
      <Secao titulo="Assinatura do cliente" icone="✍️">
        <p className="mb-2 text-sm text-zinc-500">
          O cliente confirma o estado do veículo, os itens do checklist e as avarias marcadas acima.
        </p>
        <Assinatura aoMudar={setAssinatura} />
      </Secao>

      <div className="sticky bottom-24 z-10 lg:bottom-20">
        <button className="btn-primario btn-grande w-full shadow-lg" disabled={salvando}>
          {salvando ? 'Salvando…' : '💾 Salvar ficha e colocar no quadro'}
        </button>
      </div>
    </form>
  )
}
