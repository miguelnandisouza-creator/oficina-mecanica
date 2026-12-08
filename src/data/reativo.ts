// =====================================================================
// "Gancho" (hook) que as telas usam para ler dados.
// Ele roda a consulta e REPETE sozinho sempre que algo muda no banco,
// então a tela se atualiza automaticamente (ex.: o cartão andou no quadro).
//
// Como ele sabe que algo mudou?
//  1) quando ESTE navegador salva algo (notificarMudanca);
//  2) pelo "tempo real" do Supabase, quando OUTRO aparelho salva algo;
//  3) por garantia, consultando de novo de tempos em tempos
//     (a página pública do cliente, que não tem login, usa só este).
// =====================================================================
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from './supabase'

let versao = 0
const ouvintes = new Set<() => void>()

function avisarTelas() {
  versao++
  ouvintes.forEach((f) => f())
}

let espera: ReturnType<typeof setTimeout> | undefined
/** Avisa as telas que os dados mudaram (espera um instante para juntar vários avisos) */
export function notificarMudanca() {
  clearTimeout(espera)
  espera = setTimeout(avisarTelas, 200)
}

// ---- Tempo real (só para quem está logado) ----
let canal: RealtimeChannel | null = null
let logado = false

function ligarTempoReal() {
  if (canal) return
  canal = supabase
    .channel('oficina-mudancas')
    .on('postgres_changes', { event: '*', schema: 'public' }, () => notificarMudanca())
    .subscribe()
}

function desligarTempoReal() {
  if (canal) supabase.removeChannel(canal)
  canal = null
}

if (supabaseConfigurado) {
  supabase.auth.onAuthStateChange((_evento, sessao) => {
    logado = !!sessao
    // setTimeout: o Supabase pede para não chamar outras funções dele dentro deste aviso
    setTimeout(() => {
      if (logado) ligarTempoReal()
      else desligarTempoReal()
      notificarMudanca()
    }, 0)
  })

  // Consulta de garantia: a cada 15 s sem login (página do cliente) e a cada 60 s com login
  let segundos = 0
  setInterval(() => {
    segundos += 15
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    if (!logado || segundos % 60 === 0) avisarTelas()
  }, 15_000)
}

function assinar(f: () => void) {
  ouvintes.add(f)
  return () => { ouvintes.delete(f) }
}

/**
 * Roda `consulta` e devolve o resultado (ou undefined enquanto carrega).
 * Roda de novo quando as `dependencias` mudam ou quando o banco muda.
 */
export function useDados<T>(consulta: () => Promise<T>, dependencias: unknown[] = []): T | undefined {
  const versaoAtual = useSyncExternalStore(assinar, () => versao)
  const chave = JSON.stringify(dependencias)
  const [resultado, setResultado] = useState<{ chave: string; valor: T } | null>(null)
  const refConsulta = useRef(consulta)
  refConsulta.current = consulta

  useEffect(() => {
    let ativo = true
    refConsulta.current()
      .then((valor) => { if (ativo) setResultado({ chave, valor }) })
      .catch((erro) => console.error('Erro ao carregar dados:', erro))
    return () => { ativo = false }
  }, [chave, versaoAtual])

  // Se as dependências mudaram (ex.: outro veículo), não mostra o resultado antigo
  return resultado && resultado.chave === chave ? resultado.valor : undefined
}
