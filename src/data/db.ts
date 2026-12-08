// =====================================================================
// BANCO DE DADOS LOCAL (Dexie = IndexedDB, o "banco" que vive no navegador)
//
// ATENÇÃO: só os arquivos da pasta src/data/ podem importar este arquivo.
// As telas usam as funções exportadas em src/data/index.ts.
// =====================================================================
import Dexie, { type EntityTable } from 'dexie'
import type {
  Usuario, Cliente, Veiculo, Ficha, Cartao, OrdemServico, ItemServico,
  ItemPeca, ServicoCatalogo, Peca, Oficina, RegistroHistorico,
} from './tipos'

export const db = new Dexie('oficina_db') as Dexie & {
  usuarios: EntityTable<Usuario, 'id'>
  clientes: EntityTable<Cliente, 'id'>
  veiculos: EntityTable<Veiculo, 'id'>
  fichas: EntityTable<Ficha, 'id'>
  cartoes: EntityTable<Cartao, 'id'>
  ordens: EntityTable<OrdemServico, 'id'>
  itensServico: EntityTable<ItemServico, 'id'>
  itensPeca: EntityTable<ItemPeca, 'id'>
  catalogo: EntityTable<ServicoCatalogo, 'id'>
  pecas: EntityTable<Peca, 'id'>
  oficina: EntityTable<Oficina, 'id'>
  historico: EntityTable<RegistroHistorico, 'id'>
}

// "++id" = número automático; os outros nomes são índices (para buscar rápido)
db.version(1).stores({
  usuarios: '++id, &login, perfil',
  clientes: '++id, nome, telefone',
  veiculos: '++id, &placa, clienteId',
  fichas: '++id, veiculoId, criadaEm',
  cartoes: '++id, etapa, mecanicoId, veiculoId, &codigo, criadoEm',
  ordens: '++id, &numero, cartaoId, status, pagaEm, finalizadaEm',
  itensServico: '++id, osId, mecanicoId',
  itensPeca: '++id, osId, pecaId',
  catalogo: '++id, nome',
  pecas: '++id, nome',
  oficina: 'id',
  historico: '++id, em',
})

/** Todas as tabelas (útil para transações que mexem em tudo) */
export const todasTabelas = () => [
  db.usuarios, db.clientes, db.veiculos, db.fichas, db.cartoes, db.ordens,
  db.itensServico, db.itensPeca, db.catalogo, db.pecas, db.oficina, db.historico,
]
