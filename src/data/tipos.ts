// =====================================================================
// TIPOS: descrevem o "formato" de cada informação guardada no banco.
// Os nomes dos campos são os mesmos das colunas no Supabase.
// =====================================================================

export type Perfil = 'mecanico' | 'financeiro' | 'gerencia'

/** Usuário (a senha fica guardada só no Supabase Auth, criptografada) */
export interface Usuario {
  id?: number
  login: string
  nome: string
  perfil: Perfil
  ativo: boolean
}

/** Usuário que está logado */
export interface UsuarioLogado {
  id: number
  login: string
  nome: string
  perfil: Perfil
}

export type TipoVeiculo = 'carro' | 'moto' | 'caminhao' | 'utilitario'

export interface Cliente {
  id?: number
  nome: string
  telefone: string
}

export interface Veiculo {
  id?: number
  placa: string
  tipo: TipoVeiculo
  marca: string
  modelo: string
  ano: string
  cor: string
  km: number
  clienteId: number
}

export type TipoAvaria = 'risco' | 'amassado' | 'quebrado'

/** Uma marca no mapa de avarias (x e y vão de 0 a 100, em porcentagem do desenho) */
export interface Avaria {
  id: string
  x: number
  y: number
  tipo: TipoAvaria
  obs: string
}

export interface Checklist {
  estepe: boolean
  macaco: boolean
  triangulo: boolean
  documento: boolean
}

/** Ficha técnica de entrada, preenchida quando o veículo chega */
export interface Ficha {
  id?: number
  veiculoId: number
  clienteId: number
  mecanicoId: number
  criadaEm: number
  criadaPor: number
  km: number
  combustivel: number // 0 a 4 (quartos do tanque)
  checklist: Checklist
  objetos: string
  reclamacao: string
  avarias: Avaria[]
  fotos: string[] // imagens já comprimidas (formato dataURL)
  assinatura: string | null
}

/** Etapas (colunas) do quadro Kanban, na ordem */
export type Etapa =
  | 'entrada'
  | 'diagnostico'
  | 'aguardando_aprovacao'
  | 'em_servico'
  | 'aguardando_peca'
  | 'teste_final'
  | 'pronto'
  | 'entregue'

export type SituacaoOrcamento = 'pendente' | 'aprovado' | 'recusado'

/** Cartão do Kanban: representa um veículo passando pela oficina */
export interface Cartao {
  id?: number
  fichaId: number
  veiculoId: number
  clienteId: number
  mecanicoId: number
  etapa: Etapa
  etapaDesde: number
  criadoEm: number
  entregueEm?: number
  codigo: string // código público de acompanhamento (ex.: ABC123)
  osId?: number
  orcamento?: SituacaoOrcamento
  historicoEtapas: { etapa: Etapa; em: number }[]
}

export type StatusOS = 'aberta' | 'aguardando_pagamento' | 'paga'
export type FormaPagamento = 'pix' | 'dinheiro' | 'cartao' | 'boleto'

/** Ordem de Serviço */
export interface OrdemServico {
  id?: number
  numero: number
  cartaoId: number
  status: StatusOS
  criadaEm: number
  finalizadaEm?: number
  pagaEm?: number
  maoDeObra: number
  desconto: number
  formaPagamento?: FormaPagamento
  observacoesFinanceiro: string
  observacoesMecanico: string
  // cronômetro: guarda o tempo acumulado + o momento em que o trabalho atual começou
  tempoTrabalhadoMs: number
  trabalhandoDesde: number | null
  fotosAntes: string[]
  fotosDepois: string[]
}

export interface ItemServico {
  id?: number
  osId: number
  catalogoId?: number
  descricao: string
  preco: number
  mecanicoId: number
  criadoEm: number
}

export interface ItemPeca {
  id?: number
  osId: number
  pecaId?: number
  nome: string
  quantidade: number
  precoUnitario: number
}

export interface ServicoCatalogo {
  id?: number
  nome: string
  tempoEstimadoMin: number
  preco: number
}

export interface Peca {
  id?: number
  nome: string
  quantidade: number
  minimo: number
  custo: number
  venda: number
}

export interface Oficina {
  id: number // sempre 1 (só existe uma oficina)
  nome: string
  cnpj: string
  endereco: string
  telefone: string
  logo: string | null
}

export interface RegistroHistorico {
  id?: number
  em: number
  usuarioId: number | null
  usuarioNome: string
  acao: string
  detalhe: string
}
