// Dados da oficina (nome, CNPJ, endereço...) usados na impressão da OS
import { registrarHistorico } from './historico'
import { porId, q, supabase } from './supabase'
import type { Oficina } from './tipos'

export const OFICINA_PADRAO: Oficina = {
  id: 1,
  nome: 'Oficina Mecânica',
  cnpj: '',
  endereco: '',
  telefone: '',
  logo: null,
}

export async function obterOficina(): Promise<Oficina> {
  return (await porId<Oficina>('oficina', 1)) ?? OFICINA_PADRAO
}

export async function salvarOficina(o: Oficina) {
  await q(supabase.from('oficina').upsert({ ...o, id: 1 }))
  await registrarHistorico('Alterou dados da oficina', o.nome)
}
