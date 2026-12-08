// Fotos: tirar com a câmera ou escolher da galeria (já comprimidas)
import { useRef, useState } from 'react'
import { comprimirImagem } from '../utils/imagem'

export default function Fotos({ fotos, aoAdicionar, aoRemover, somenteLeitura }: {
  fotos: string[]
  aoAdicionar?: (foto: string) => void | Promise<void>
  aoRemover?: (indice: number) => void
  somenteLeitura?: boolean
}) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galeriaRef = useRef<HTMLInputElement>(null)
  const [processando, setProcessando] = useState(false)
  const [ampliada, setAmpliada] = useState<string | null>(null)

  async function aoEscolher(arquivos: FileList | null) {
    if (!arquivos?.length || !aoAdicionar) return
    setProcessando(true)
    try {
      for (const arq of Array.from(arquivos)) await aoAdicionar(await comprimirImagem(arq))
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setProcessando(false)
      if (cameraRef.current) cameraRef.current.value = ''
      if (galeriaRef.current) galeriaRef.current.value = ''
    }
  }

  return (
    <div>
      {!somenteLeitura && (
        <div className="mb-3 flex flex-wrap gap-2">
          {/* capture="environment" abre direto a câmera traseira no celular */}
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => aoEscolher(e.target.files)} />
          <input ref={galeriaRef} type="file" accept="image/*" multiple hidden
            onChange={(e) => aoEscolher(e.target.files)} />
          <button type="button" className="btn-secundario btn-grande flex-1" onClick={() => cameraRef.current?.click()}>
            📷 Câmera
          </button>
          <button type="button" className="btn-secundario btn-grande flex-1" onClick={() => galeriaRef.current?.click()}>
            🖼️ Galeria
          </button>
        </div>
      )}
      {processando && <p className="mb-2 text-sm text-zinc-500">Comprimindo foto…</p>}
      {fotos.length === 0 ? (
        <p className="text-sm text-zinc-400">Nenhuma foto.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {fotos.map((f, i) => (
            <div key={i} className="relative">
              <img src={f} alt={`Foto ${i + 1}`} onClick={() => setAmpliada(f)}
                className="aspect-square w-full cursor-zoom-in rounded-lg object-cover" />
              {!somenteLeitura && aoRemover && (
                <button type="button" onClick={() => aoRemover(i)}
                  className="absolute right-1 top-1 h-7 w-7 rounded-full bg-black/70 text-sm text-white" aria-label="Remover foto">
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {ampliada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setAmpliada(null)}>
          <img src={ampliada} alt="Foto ampliada" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </div>
  )
}
