// =====================================================================
// DADOS DE EXEMPLO: para o sistema já abrir "cheio" e dar para testar tudo
// =====================================================================
import { db, todasTabelas } from './db'
import { ORDEM_ETAPAS } from './kanban'
import type {
  Avaria, Cartao, Etapa, ItemPeca, ItemServico, OrdemServico, Peca, ServicoCatalogo, TipoVeiculo,
} from './tipos'

const HORA = 60 * 60 * 1000
const DIA = 24 * HORA

// Gerador de números "aleatórios" previsível (sempre gera os mesmos dados)
function criarAleatorio(semente: number) {
  let a = semente
  const rnd = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const entre = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min
  const escolher = <T,>(lista: T[]) => lista[Math.floor(rnd() * lista.length)]
  return { rnd, entre, escolher }
}

const CATALOGO: Omit<ServicoCatalogo, 'id'>[] = [
  { nome: 'Troca de óleo e filtro', tempoEstimadoMin: 40, preco: 80 },
  { nome: 'Alinhamento', tempoEstimadoMin: 40, preco: 90 },
  { nome: 'Balanceamento (4 rodas)', tempoEstimadoMin: 40, preco: 80 },
  { nome: 'Troca de pastilhas de freio', tempoEstimadoMin: 60, preco: 150 },
  { nome: 'Troca de discos de freio', tempoEstimadoMin: 90, preco: 180 },
  { nome: 'Revisão completa', tempoEstimadoMin: 180, preco: 350 },
  { nome: 'Diagnóstico eletrônico (scanner)', tempoEstimadoMin: 30, preco: 120 },
  { nome: 'Troca de correia dentada', tempoEstimadoMin: 180, preco: 380 },
  { nome: 'Troca de amortecedores (par)', tempoEstimadoMin: 120, preco: 260 },
  { nome: 'Higienização do ar-condicionado', tempoEstimadoMin: 40, preco: 120 },
  { nome: 'Recarga de gás do ar-condicionado', tempoEstimadoMin: 60, preco: 220 },
  { nome: 'Troca de embreagem', tempoEstimadoMin: 300, preco: 600 },
  { nome: 'Limpeza de bicos injetores', tempoEstimadoMin: 60, preco: 180 },
  { nome: 'Troca de bateria', tempoEstimadoMin: 20, preco: 40 },
  { nome: 'Troca de velas de ignição', tempoEstimadoMin: 40, preco: 90 },
  { nome: 'Revisão de moto', tempoEstimadoMin: 90, preco: 180 },
]

const PECAS: Omit<Peca, 'id'>[] = [
  { nome: 'Óleo 5W30 sintético (litro)', quantidade: 40, minimo: 20, custo: 28, venda: 45 },
  { nome: 'Óleo 15W40 diesel (litro)', quantidade: 30, minimo: 20, custo: 22, venda: 38 },
  { nome: 'Filtro de óleo', quantidade: 15, minimo: 8, custo: 18, venda: 35 },
  { nome: 'Filtro de ar', quantidade: 10, minimo: 6, custo: 25, venda: 48 },
  { nome: 'Filtro de combustível', quantidade: 6, minimo: 5, custo: 30, venda: 58 },
  { nome: 'Filtro de cabine', quantidade: 4, minimo: 5, custo: 22, venda: 45 },
  { nome: 'Pastilha de freio dianteira (jogo)', quantidade: 8, minimo: 4, custo: 70, venda: 140 },
  { nome: 'Disco de freio (par)', quantidade: 3, minimo: 2, custo: 180, venda: 320 },
  { nome: 'Fluido de freio DOT4', quantidade: 12, minimo: 5, custo: 18, venda: 35 },
  { nome: 'Kit correia dentada', quantidade: 2, minimo: 2, custo: 160, venda: 290 },
  { nome: 'Amortecedor dianteiro', quantidade: 4, minimo: 4, custo: 190, venda: 340 },
  { nome: 'Bateria 60Ah', quantidade: 3, minimo: 2, custo: 380, venda: 560 },
  { nome: 'Vela de ignição', quantidade: 24, minimo: 12, custo: 18, venda: 35 },
  { nome: 'Lâmpada H4', quantidade: 10, minimo: 6, custo: 12, venda: 28 },
  { nome: 'Palheta do limpador (par)', quantidade: 2, minimo: 4, custo: 30, venda: 60 },
  { nome: 'Aditivo de radiador (litro)', quantidade: 15, minimo: 6, custo: 15, venda: 30 },
  { nome: 'Kit embreagem', quantidade: 1, minimo: 1, custo: 650, venda: 980 },
  { nome: 'Gás refrigerante R134a (kg)', quantidade: 5, minimo: 2, custo: 60, venda: 120 },
  { nome: 'Kit relação de moto', quantidade: 3, minimo: 2, custo: 140, venda: 250 },
  { nome: 'Pneu aro 14', quantidade: 6, minimo: 4, custo: 280, venda: 420 },
]

const CLIENTES = [
  ['Carlos Almeida', '(11) 98765-4321'], ['Mariana Souza', '(11) 99876-1234'],
  ['Roberto Lima', '(11) 97654-3210'], ['Fernanda Costa', '(11) 96543-2109'],
  ['Transportadora Rota Sul', '(11) 3456-7890'], ['Paulo Henrique', '(11) 95432-1098'],
  ['Juliana Martins', '(11) 94321-0987'], ['André Oliveira', '(11) 93210-9876'],
  ['Beatriz Rocha', '(11) 92109-8765'], ['Lucas Pereira', '(11) 91098-7654'],
  ['Patrícia Gomes', '(11) 99988-7766'], ['Ricardo Nunes', '(11) 98877-6655'],
  ['Camila Ribeiro', '(11) 97766-5544'], ['Eduardo Santos', '(11) 96655-4433'],
  ['Gabriela Ferreira', '(11) 95544-3322'], ['Marcos Vieira', '(11) 94433-2211'],
  ['Sandra Barbosa', '(11) 93322-1100'], ['Thiago Carvalho', '(11) 92211-0099'],
]

const VEICULOS: [string, TipoVeiculo, string, string, string, string][] = [
  ['BRA2E19', 'carro', 'Volkswagen', 'Gol 1.0', '2018', 'Prata'],
  ['RIO4F56', 'carro', 'Fiat', 'Argo Drive', '2021', 'Branco'],
  ['SPA1B23', 'carro', 'Chevrolet', 'Onix LT', '2020', 'Preto'],
  ['QWE5R67', 'moto', 'Honda', 'CG 160 Fan', '2022', 'Vermelha'],
  ['TRK9A01', 'caminhao', 'Mercedes-Benz', 'Accelo 1016', '2017', 'Branco'],
  ['HBX3C45', 'carro', 'Hyundai', 'HB20 Comfort', '2019', 'Cinza'],
  ['JKL7M89', 'utilitario', 'Fiat', 'Fiorino', '2020', 'Branco'],
  ['ZXC2V34', 'carro', 'Toyota', 'Corolla XEi', '2016', 'Prata'],
  ['MNB6N78', 'moto', 'Yamaha', 'Fazer 250', '2021', 'Azul'],
  ['POI8U12', 'carro', 'Renault', 'Kwid Zen', '2022', 'Laranja'],
  ['LKJ4H56', 'carro', 'Jeep', 'Renegade', '2019', 'Verde'],
  ['TRK2B33', 'caminhao', 'Volvo', 'FH 540', '2015', 'Azul'],
  ['GHJ1K23', 'carro', 'Ford', 'Ka SE', '2017', 'Vermelho'],
  ['VBN5M67', 'carro', 'Nissan', 'Kicks SV', '2021', 'Branco'],
  ['ASD9F01', 'carro', 'Honda', 'Civic EXL', '2018', 'Preto'],
  ['QAZ3W45', 'carro', 'Volkswagen', 'Polo Highline', '2020', 'Cinza'],
  ['WSX7E89', 'utilitario', 'Renault', 'Master', '2018', 'Branco'],
  ['EDC2R34', 'carro', 'Chevrolet', 'Tracker', '2022', 'Prata'],
]

const RECLAMACOES = [
  'Barulho ao frear', 'Luz da injeção acesa no painel', 'Revisão dos 40 mil km',
  'Carro puxando para a direita', 'Ar-condicionado não gela', 'Troca de óleo vencida',
  'Embreagem patinando', 'Motor falhando em marcha lenta', 'Barulho na suspensão dianteira',
  'Bateria descarregando', 'Vibração no volante acima de 80 km/h', 'Revisão preventiva',
]

/** Apaga tudo e carrega os dados de exemplo */
export async function carregarDadosExemplo() {
  const { rnd, entre, escolher } = criarAleatorio(20251208)
  const agora = Date.now()

  await db.transaction('rw', todasTabelas(), async () => {
    for (const t of todasTabelas()) await t.clear()

    // ---- Usuários (senha 1234 para todos) ----
    const idRecepcao = (await db.usuarios.add({ login: 'recepcao', nome: 'Recepção', senha: '1234', perfil: 'mecanico', ativo: true })) as number
    const idJoao = (await db.usuarios.add({ login: 'mecanico1', nome: 'João', senha: '1234', perfil: 'mecanico', ativo: true })) as number
    const idPedro = (await db.usuarios.add({ login: 'mecanico2', nome: 'Pedro', senha: '1234', perfil: 'mecanico', ativo: true })) as number
    await db.usuarios.add({ login: 'financeiro', nome: 'Financeiro', senha: '1234', perfil: 'financeiro', ativo: true })
    await db.usuarios.add({ login: 'gerente', nome: 'Gerente', senha: '1234', perfil: 'gerencia', ativo: true })
    const mecanicos = [idJoao, idPedro]

    await db.oficina.put({
      id: 1,
      nome: 'Auto Center Chave de Roda',
      cnpj: '12.345.678/0001-90',
      endereco: 'Av. das Oficinas, 1500, Centro, São Paulo/SP',
      telefone: '(11) 3333-4444',
      logo: null,
    })

    const catalogoIds = (await db.catalogo.bulkAdd(CATALOGO as ServicoCatalogo[], { allKeys: true })) as number[]
    const catalogo = CATALOGO.map((s, i) => ({ ...s, id: catalogoIds[i] }))
    const pecaIds = (await db.pecas.bulkAdd(PECAS as Peca[], { allKeys: true })) as number[]
    const pecas = PECAS.map((p, i) => ({ ...p, id: pecaIds[i] }))

    const clienteIds = (await db.clientes.bulkAdd(
      CLIENTES.map(([nome, telefone]) => ({ nome, telefone })), { allKeys: true })) as number[]
    const veiculos: { id: number; clienteId: number; tipo: TipoVeiculo; km: number }[] = []
    for (let i = 0; i < VEICULOS.length; i++) {
      const [placa, tipo, marca, modelo, ano, cor] = VEICULOS[i]
      const clienteId = clienteIds[i % clienteIds.length]
      const km = tipo === 'caminhao' ? entre(180000, 600000) : entre(15000, 140000)
      const id = (await db.veiculos.add({ placa, tipo, marca, modelo, ano, cor, km, clienteId })) as number
      veiculos.push({ id, clienteId, tipo, km })
    }

    let numeroOS = 1000
    let codigoSeq = 0
    const codigo = () => {
      codigoSeq++
      const base = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
      return `${base[codigoSeq % 24]}${base[(codigoSeq * 7) % 24]}${base[(codigoSeq * 13) % 24]}${100 + codigoSeq}`
    }

    const avariasAleatorias = (): Avaria[] =>
      Array.from({ length: entre(0, 3) }, (_, i) => ({
        id: `a${i}`, x: entre(15, 85), y: entre(10, 90),
        tipo: escolher(['risco', 'amassado', 'quebrado'] as const),
        obs: escolher(['', 'Pequeno', 'Já existia', 'Próximo à maçaneta']),
      }))

    /** Cria ficha + cartão + (opcional) OS com itens */
    async function criarPassagem(opts: {
      veiculo: (typeof veiculos)[number]
      mecanicoId: number
      entrada: number
      etapa: Etapa
      etapaDesde: number
      comOS: boolean
      status?: OrdemServico['status']
      pagaEm?: number
      finalizadaEm?: number
      entregueEm?: number
      trabalhandoDesde?: number | null
      tempoMs?: number
      orcamento?: Cartao['orcamento']
    }) {
      const v = opts.veiculo
      const fichaId = (await db.fichas.add({
        veiculoId: v.id, clienteId: v.clienteId, mecanicoId: opts.mecanicoId,
        criadaEm: opts.entrada, criadaPor: idRecepcao, km: v.km,
        combustivel: entre(0, 4),
        checklist: { estepe: rnd() > 0.2, macaco: rnd() > 0.3, triangulo: rnd() > 0.2, documento: rnd() > 0.1 },
        objetos: escolher(['', '', 'Óculos de sol no porta-luvas', 'Cadeirinha de bebê', 'Pen drive no som']),
        reclamacao: escolher(RECLAMACOES),
        avarias: avariasAleatorias(),
        fotos: [], assinatura: null,
      })) as number

      // Histórico de etapas: passa por todas até a etapa atual
      const idxFinal = ORDEM_ETAPAS.indexOf(opts.etapa)
      const caminho = ORDEM_ETAPAS.slice(0, idxFinal + 1)
        .filter((e) => e !== 'aguardando_peca' || opts.etapa === 'aguardando_peca')
        .filter((e) => e !== 'aguardando_aprovacao' || opts.orcamento)
      const passo = (opts.etapaDesde - opts.entrada) / Math.max(1, caminho.length - 1)
      const historicoEtapas = caminho.map((e, i) => ({
        etapa: e, em: i === caminho.length - 1 ? opts.etapaDesde : Math.round(opts.entrada + passo * i),
      }))

      const cartaoId = (await db.cartoes.add({
        fichaId, veiculoId: v.id, clienteId: v.clienteId, mecanicoId: opts.mecanicoId,
        etapa: opts.etapa, etapaDesde: opts.etapaDesde, criadoEm: opts.entrada,
        entregueEm: opts.entregueEm, codigo: codigo(), orcamento: opts.orcamento, historicoEtapas,
      })) as number

      if (opts.comOS) {
        numeroOS++
        const osId = (await db.ordens.add({
          numero: numeroOS, cartaoId, status: opts.status ?? 'aberta',
          criadaEm: opts.entrada + HORA, finalizadaEm: opts.finalizadaEm, pagaEm: opts.pagaEm,
          maoDeObra: rnd() > 0.6 ? escolher([50, 80, 100, 150]) : 0,
          desconto: rnd() > 0.8 ? escolher([20, 30, 50]) : 0,
          formaPagamento: opts.pagaEm ? escolher(['pix', 'pix', 'cartao', 'dinheiro', 'boleto'] as const) : undefined,
          observacoesFinanceiro: '', observacoesMecanico: '',
          tempoTrabalhadoMs: opts.tempoMs ?? 0, trabalhandoDesde: opts.trabalhandoDesde ?? null,
          fotosAntes: [], fotosDepois: [],
        })) as number
        await db.cartoes.update(cartaoId, { osId })

        const listaServicos = v.tipo === 'moto'
          ? catalogo.filter((s) => /moto|óleo|bateria/i.test(s.nome))
          : catalogo.filter((s) => s.nome !== 'Revisão de moto')
        const itensS: ItemServico[] = []
        const qtdServicos = entre(1, 3)
        for (let i = 0; i < qtdServicos; i++) {
          const s = escolher(listaServicos)
          if (itensS.some((x) => x.catalogoId === s.id)) continue
          itensS.push({
            osId, catalogoId: s.id, descricao: s.nome, preco: s.preco,
            mecanicoId: opts.mecanicoId, criadoEm: opts.entrada + 2 * HORA,
          })
        }
        await db.itensServico.bulkAdd(itensS)
        const itensP: ItemPeca[] = []
        const qtdPecas = entre(0, 3)
        for (let i = 0; i < qtdPecas; i++) {
          const p = escolher(pecas)
          if (itensP.some((x) => x.pecaId === p.id)) continue
          itensP.push({ osId, pecaId: p.id, nome: p.nome, quantidade: p.nome.includes('litro') ? entre(3, 5) : 1, precoUnitario: p.venda })
        }
        await db.itensPeca.bulkAdd(itensP)
      }
      return cartaoId
    }

    // ---- 45 passagens antigas, entregues e pagas nos últimos 30 dias ----
    for (let i = 0; i < 45; i++) {
      const diasAtras = entre(1, 29)
      const entrada = agora - diasAtras * DIA - entre(1, 4) * HORA
      const permanencia = entre(4, 60) * HORA
      const entregueEm = Math.min(entrada + permanencia, agora - 2 * HORA)
      await criarPassagem({
        veiculo: escolher(veiculos), mecanicoId: escolher(mecanicos), entrada,
        etapa: 'entregue', etapaDesde: entregueEm, entregueEm, comOS: true, status: 'paga',
        finalizadaEm: entregueEm - HORA, pagaEm: entregueEm, tempoMs: entre(60, 300) * 60 * 1000,
        orcamento: rnd() > 0.5 ? 'aprovado' : undefined,
      })
    }

    // ---- 15 veículos ativos, espalhados pelas etapas ----
    type Ativo = { etapa: Etapa; horas: number; os: boolean; status?: OrdemServico['status']; trabalhando?: boolean; tempoMin?: number; orcamento?: Cartao['orcamento'] }
    const ativos: Ativo[] = [
      { etapa: 'entrada', horas: 1, os: false },
      { etapa: 'entrada', horas: 3, os: false },
      { etapa: 'diagnostico', horas: 5, os: false },
      { etapa: 'diagnostico', horas: 74, os: false },
      { etapa: 'aguardando_aprovacao', horas: 20, os: true, orcamento: 'pendente' },
      { etapa: 'aguardando_aprovacao', horas: 84, os: true, orcamento: 'pendente' },
      { etapa: 'em_servico', horas: 2, os: true, trabalhando: true, tempoMin: 35 },
      { etapa: 'em_servico', horas: 6, os: true, trabalhando: false, tempoMin: 95 },
      { etapa: 'em_servico', horas: 1, os: true, trabalhando: true, tempoMin: 0 },
      { etapa: 'aguardando_peca', horas: 60, os: true, tempoMin: 70 },
      { etapa: 'aguardando_peca', horas: 10, os: true, tempoMin: 45 },
      { etapa: 'teste_final', horas: 2, os: true, status: 'aguardando_pagamento', tempoMin: 150 },
      { etapa: 'pronto', horas: 4, os: true, status: 'aguardando_pagamento', tempoMin: 120 },
      { etapa: 'pronto', horas: 26, os: true, status: 'paga', tempoMin: 200, orcamento: 'aprovado' },
      { etapa: 'entregue', horas: 1, os: true, status: 'paga', tempoMin: 90 },
    ]
    for (let i = 0; i < ativos.length; i++) {
      const a = ativos[i]
      const etapaDesde = agora - a.horas * HORA
      const entrada = etapaDesde - entre(1, 20) * HORA
      const terminado = a.status === 'aguardando_pagamento' || a.status === 'paga'
      await criarPassagem({
        veiculo: veiculos[i],
        mecanicoId: i % 5 === 4 ? idRecepcao : mecanicos[i % 2],
        entrada, etapa: a.etapa, etapaDesde, comOS: a.os, status: a.status,
        finalizadaEm: terminado ? etapaDesde - HORA : undefined,
        pagaEm: a.status === 'paga' ? etapaDesde : undefined,
        entregueEm: a.etapa === 'entregue' ? etapaDesde : undefined,
        trabalhandoDesde: a.trabalhando ? agora - entre(10, 40) * 60 * 1000 : null,
        tempoMs: (a.tempoMin ?? 0) * 60 * 1000,
        orcamento: a.orcamento,
      })
    }

    await db.historico.add({
      em: agora, usuarioId: null, usuarioNome: 'Sistema',
      acao: 'Carregou dados de exemplo', detalhe: '15 veículos ativos, 45 OS pagas, catálogo e estoque',
    })
  })
}

/** Na primeira vez que o sistema abre (banco vazio), carrega os exemplos */
export async function garantirDadosIniciais() {
  if ((await db.usuarios.count()) === 0) await carregarDadosExemplo()
}
