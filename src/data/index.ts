// =====================================================================
// PORTA DE ENTRADA DA CAMADA DE DADOS
// As telas importam SEMPRE daqui: import { listarOrdens } from '../data'
// Nunca importe './supabase' fora desta pasta.
// =====================================================================
export * from './tipos'
export { useDados, notificarMudanca } from './reativo'
export { supabaseConfigurado } from './supabase'
export { definirUsuarioAtual, registrarHistorico, listarHistorico } from './historico'
export { entrar, sairDoSistema, obterUsuarioDaSessao, listarUsuarios, listarMecanicos, salvarUsuario } from './usuarios'
export { listarServicosCatalogo, listarServicosParaMecanico, salvarServicoCatalogo, excluirServicoCatalogo } from './catalogo'
export { listarPecas, listarPecasParaMecanico, listarPecasEstoqueBaixo, salvarPeca, excluirPeca } from './estoque'
export { obterOficina, salvarOficina, OFICINA_PADRAO } from './oficina'
export { buscarVeiculoPorPlaca, normalizarPlaca, type PassagemAnterior } from './veiculos'
export { criarFicha, type NovaFicha } from './fichas'
export {
  ORDEM_ETAPAS, NOME_ETAPA, LIMITE_PARADO_MS, acoesDisponiveis, executarAcao, moverCartao,
  listarCartoesQuadro, listarMeusVeiculos, listarTotaisDosCartoes,
  type Acao, type AcaoDisponivel, type CartaoQuadro,
} from './kanban'
export {
  NOME_STATUS_OS, NOME_FORMA_PAGAMENTO, calcularTotais, listarOrdens, obterOrdemCompleta,
  atualizarValoresOS, alterarPrecoServico, alterarPrecoPeca, adicionarServicoNaOS, removerServicoDaOS,
  marcarComoPaga, type Totais, type LinhaListaOS, type OrdemCompleta,
} from './ordens'
export {
  obterExecucao, adicionarServicoExecucao, removerServicoExecucao, adicionarPecaExecucao,
  removerPecaExecucao, salvarObservacoesExecucao, adicionarFotoExecucao, removerFotoExecucao,
  type DadosExecucao,
} from './execucao'
export {
  obterAcompanhamento, responderOrcamento, linkAcompanhamento, linkWhatsApp,
  type DadosAcompanhamento,
} from './acompanhamento'
export { obterDashboard, type DadosDashboard } from './dashboard'
export { carregarDadosExemplo, garantirDadosIniciais } from './seed'
