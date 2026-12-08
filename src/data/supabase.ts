// =====================================================================
// CONEXÃO COM O SUPABASE (o banco de dados na nuvem)
//
// O endereço e a chave PÚBLICA vêm do arquivo .env (que não vai pro GitHub):
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_ANON_KEY=sb_publishable_...
//
// ATENÇÃO: só os arquivos da pasta src/data/ podem importar este arquivo.
// NUNCA coloque aqui a chave secreta (sb_secret_...).
// =====================================================================
import { createClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? ''
const chave = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? ''

/** false quando o .env ainda não foi preenchido (o sistema mostra um aviso) */
export const supabaseConfigurado = url.startsWith('http') && chave.length > 0

export const supabase = createClient(
  supabaseConfigurado ? url : 'http://localhost:54321',
  supabaseConfigurado ? chave : 'nao-configurado',
  { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'oficina.supabase' } },
)

/** Domínio "de mentira" usado para transformar o login (ex.: joao) em e-mail */
export const DOMINIO_LOGIN = 'oficina.app'

// Resposta do Supabase. O `data` fica "solto" (any): quem chama diz o formato esperado.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Resposta = { data: any; error: { message: string } | null }

/** Traduz as mensagens de erro mais comuns para português */
function traduzirErro(msg: string) {
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return 'Sem conexão com o servidor. Verifique a internet.'
  if (/JWT|not authenticated|permission denied|row-level security/i.test(msg)) return 'Sem permissão. Faça login novamente.'
  if (/duplicate key.*placa/i.test(msg)) return 'Já existe um veículo com essa placa.'
  if (/duplicate key/i.test(msg)) return 'Esse registro já existe.'
  return msg
}

/** Executa uma consulta e transforma erro em exceção (com mensagem em português) */
export async function q<T>(consulta: PromiseLike<Resposta>): Promise<T> {
  const { data, error } = await consulta
  if (error) throw new Error(traduzirErro(error.message))
  return data as T
}

/**
 * Busca TODAS as linhas de uma consulta, em blocos de 1000
 * (o Supabase devolve no máximo 1000 linhas por vez).
 */
export async function todos<T>(montar: (de: number, ate: number) => PromiseLike<Resposta>): Promise<T[]> {
  const BLOCO = 1000
  const lista: T[] = []
  for (let de = 0; ; de += BLOCO) {
    const parte = await q<T[] | null>(montar(de, de + BLOCO - 1))
    lista.push(...(parte ?? []))
    if (!parte || parte.length < BLOCO) return lista
  }
}

/** Busca várias linhas pelo id e devolve um "mapa" id → linha */
export async function porIds<T extends { id?: number }>(tabela: string, ids: (number | null | undefined)[], colunas = '*') {
  const unicos = [...new Set(ids.filter((i): i is number => typeof i === 'number'))]
  const mapa = new Map<number, T>()
  for (let i = 0; i < unicos.length; i += 200) {
    const parte = await q<T[]>(supabase.from(tabela).select(colunas).in('id', unicos.slice(i, i + 200)))
    for (const linha of parte ?? []) mapa.set(linha.id!, linha)
  }
  return mapa
}

/** Busca uma linha pelo id (ou null se não existir) */
export async function porId<T>(tabela: string, id: number | null | undefined, colunas = '*'): Promise<T | null> {
  if (typeof id !== 'number') return null
  return q<T | null>(supabase.from(tabela).select(colunas).eq('id', id).maybeSingle())
}
