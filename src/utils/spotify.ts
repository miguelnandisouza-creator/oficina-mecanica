// =====================================================================
// SPOTIFY: login e acesso à API
//
// O login usa o método "PKCE", feito para sites: NÃO existe senha nem chave
// secreta guardada no sistema. Só o "Client ID" (público), que vem do .env:
//   VITE_SPOTIFY_CLIENT_ID=...
// O Spotify devolve um "token" (crachá temporário) que guardamos no navegador.
// =====================================================================

const CLIENT_ID = (import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined)?.trim() ?? ''
const CHAVE_TOKEN = 'oficina.spotify'
const CHAVE_LOGIN = 'oficina.spotify.login'

/** Endereço para onde o Spotify manda o usuário de volta depois do login */
export const CAMINHO_RETORNO = '/spotify-retorno'

const PERMISSOES = [
  'streaming', // tocar no navegador (exige Premium)
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
].join(' ')

export const spotifyConfigurado = CLIENT_ID.length > 0

interface Token { acesso: string; renovacao: string; expiraEm: number }

function lerToken(): Token | null {
  try { return JSON.parse(localStorage.getItem(CHAVE_TOKEN) ?? 'null') } catch { return null }
}

function guardarToken(dados: { access_token: string; refresh_token?: string; expires_in: number }) {
  const anterior = lerToken()
  const token: Token = {
    acesso: dados.access_token,
    renovacao: dados.refresh_token ?? anterior?.renovacao ?? '',
    expiraEm: Date.now() + dados.expires_in * 1000,
  }
  localStorage.setItem(CHAVE_TOKEN, JSON.stringify(token))
}

export function spotifyConectado() {
  return !!lerToken()
}

export function desconectarSpotify() {
  localStorage.removeItem(CHAVE_TOKEN)
}

function redirecionamento() {
  return window.location.origin + CAMINHO_RETORNO
}

/** Texto aleatório e seguro */
function aleatorio(tamanho: number) {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(tamanho))
  return Array.from(bytes, (b) => letras[b % letras.length]).join('')
}

async function desafio(verificador: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Leva o usuário para a página de login do Spotify */
export async function conectarSpotify() {
  if (!spotifyConfigurado) throw new Error('Falta o Client ID do Spotify (VITE_SPOTIFY_CLIENT_ID).')
  if (!window.isSecureContext || !crypto.subtle) {
    throw new Error('O Spotify só funciona em https:// ou em http://127.0.0.1 (não em localhost nem no IP da rede).')
  }
  const verificador = aleatorio(64)
  const estado = aleatorio(16)
  localStorage.setItem(CHAVE_LOGIN, JSON.stringify({
    verificador, estado, voltarPara: window.location.pathname + window.location.search,
  }))
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirecionamento(),
    code_challenge_method: 'S256',
    code_challenge: await desafio(verificador),
    scope: PERMISSOES,
    state: estado,
  })
  window.location.href = `https://accounts.spotify.com/authorize?${params}`
}

async function pedirToken(corpo: Record<string, string>) {
  const resp = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...corpo }),
  })
  const dados = await resp.json()
  if (!resp.ok) throw new Error(dados.error_description || dados.error || 'Falha no login do Spotify.')
  guardarToken(dados)
}

/**
 * Chamado quando o Spotify devolve o usuário para /spotify-retorno.
 * Troca o "code" pelo token e volta para a tela onde o usuário estava.
 */
export async function concluirRetornoSpotify() {
  const params = new URLSearchParams(window.location.search)
  const login = JSON.parse(localStorage.getItem(CHAVE_LOGIN) ?? 'null') as
    { verificador: string; estado: string; voltarPara: string } | null
  localStorage.removeItem(CHAVE_LOGIN)
  let erro = params.get('error')
  try {
    if (!erro && login && params.get('code') && params.get('state') === login.estado) {
      await pedirToken({
        grant_type: 'authorization_code',
        code: params.get('code')!,
        redirect_uri: redirecionamento(),
        code_verifier: login.verificador,
      })
    } else if (!erro) {
      erro = 'Login do Spotify inválido. Tente de novo.'
    }
  } catch (e) {
    erro = (e as Error).message
  }
  if (erro) sessionStorage.setItem('oficina.spotify.erro', erro === 'access_denied' ? 'Você não autorizou o Spotify.' : erro)
  window.history.replaceState(null, '', login?.voltarPara || '/')
}

/** Erro que aconteceu no último login (aparece uma vez só) */
export function erroDoLoginSpotify() {
  const e = sessionStorage.getItem('oficina.spotify.erro')
  sessionStorage.removeItem('oficina.spotify.erro')
  return e
}

/** Devolve um token válido, renovando sozinho quando está para vencer */
export async function obterTokenSpotify(): Promise<string> {
  const t = lerToken()
  if (!t) throw new Error('Spotify desconectado.')
  if (Date.now() < t.expiraEm - 60_000) return t.acesso
  try {
    await pedirToken({ grant_type: 'refresh_token', refresh_token: t.renovacao })
  } catch (e) {
    desconectarSpotify()
    throw e
  }
  return lerToken()!.acesso
}

/** Chama a API do Spotify (https://api.spotify.com/v1/...) */
export async function apiSpotify<T = unknown>(caminho: string, opcoes: { metodo?: string; corpo?: unknown } = {}): Promise<T | null> {
  const resp = await fetch(`https://api.spotify.com/v1${caminho}`, {
    method: opcoes.metodo ?? 'GET',
    headers: {
      Authorization: `Bearer ${await obterTokenSpotify()}`,
      ...(opcoes.corpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
  })
  if (resp.status === 204 || resp.status === 202) return null
  const texto = await resp.text()
  const dados = texto ? JSON.parse(texto) : null
  if (!resp.ok) {
    const msg: string = dados?.error?.message ?? `Erro ${resp.status} no Spotify.`
    if (resp.status === 401) desconectarSpotify()
    if (resp.status === 403 && /premium/i.test(msg)) throw new Error('O Spotify exige conta Premium para tocar por aqui.')
    if (resp.status === 404 && /device/i.test(msg)) throw new Error('O tocador ainda está ligando. Tente de novo em alguns segundos.')
    throw new Error(msg)
  }
  return dados as T
}
