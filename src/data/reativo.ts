// "Gancho" (hook) que as telas usam para ler dados.
// Ele roda a consulta e REPETE sozinho sempre que algo muda no banco,
// então a tela se atualiza automaticamente (ex.: o cartão andou no quadro).
//
// Ao trocar o Dexie pelo Supabase, este arquivo seria reescrito
// (por exemplo, usando as "assinaturas em tempo real" do Supabase).
import { useLiveQuery } from 'dexie-react-hooks'

export function useDados<T>(consulta: () => Promise<T>, dependencias: unknown[] = []): T | undefined {
  return useLiveQuery(consulta, dependencias)
}
