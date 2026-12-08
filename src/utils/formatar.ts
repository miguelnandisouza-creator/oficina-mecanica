// Funções para mostrar números e datas no formato brasileiro

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 1234.5 → "R$ 1.234,50" */
export function dinheiro(valor: number) {
  return moeda.format(valor || 0)
}

/** 08/12/2026 */
export function data(ms: number) {
  return new Date(ms).toLocaleDateString('pt-BR')
}

/** 08/12/2026 14:32 */
export function dataHora(ms: number) {
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

/** 14:32 */
export function hora(ms: number) {
  return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** Duração legível: "45 min", "3 h 20 min", "2 dias e 4 h" */
export function duracao(ms: number) {
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h} h${min % 60 ? ` ${min % 60} min` : ''}`
  const d = Math.floor(h / 24)
  return `${d} dia${d > 1 ? 's' : ''}${h % 24 ? ` e ${h % 24} h` : ''}`
}

/** Tempo desde um momento: "há 3 h" */
export function haQuantoTempo(ms: number, agora = Date.now()) {
  const d = duracao(agora - ms)
  return d === 'agora' ? 'agora mesmo' : `há ${d}`
}

/** Cronômetro: 01:05:09 */
export function cronometro(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = s % 60
  return [h, m, seg].map((n) => String(n).padStart(2, '0')).join(':')
}

/** Converte texto digitado ("1.234,56" ou "1234.56") em número */
export function lerNumero(texto: string) {
  const limpo = texto.replace(/[^\d,.-]/g, '')
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  const n = Number(normalizado)
  return Number.isFinite(n) ? n : 0
}

/** Placa com traço para exibição: ABC1D23 → ABC-1D23 */
export function placa(p: string) {
  return p.length === 7 ? `${p.slice(0, 3)}-${p.slice(3)}` : p
}
