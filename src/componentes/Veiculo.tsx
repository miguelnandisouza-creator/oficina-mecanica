// Ícones e nomes dos tipos de veículo
import type { TipoVeiculo } from '../data'

export const TIPOS_VEICULO: { tipo: TipoVeiculo; nome: string; icone: string }[] = [
  { tipo: 'carro', nome: 'Carro', icone: '🚗' },
  { tipo: 'moto', nome: 'Moto', icone: '🏍️' },
  { tipo: 'caminhao', nome: 'Caminhão', icone: '🚚' },
  { tipo: 'utilitario', nome: 'Utilitário', icone: '🚐' },
]

export function IconeVeiculo({ tipo, className = '' }: { tipo: TipoVeiculo; className?: string }) {
  const t = TIPOS_VEICULO.find((x) => x.tipo === tipo)
  return <span className={className} title={t?.nome} role="img" aria-label={t?.nome}>{t?.icone ?? '🚗'}</span>
}
