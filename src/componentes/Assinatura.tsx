// Campo de assinatura: o cliente assina com o dedo (ou mouse) na tela
import { useEffect, useRef, useState } from 'react'

export default function Assinatura({ aoMudar }: { aoMudar: (imagem: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const desenhando = useRef(false)
  const [vazia, setVazia] = useState(true)

  // Ajusta o tamanho interno do canvas à tela (para o traço não ficar borrado)
  useEffect(() => {
    const canvas = canvasRef.current!
    const escala = window.devicePixelRatio || 1
    const { width, height } = canvas.getBoundingClientRect()
    canvas.width = width * escala
    canvas.height = height * escala
    const ctx = canvas.getContext('2d')!
    ctx.scale(escala, escala)
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#111827'
  }, [])

  function posicao(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  function iniciar(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    desenhando.current = true
    const ctx = e.currentTarget.getContext('2d')!
    const { x, y } = posicao(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  function mover(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!desenhando.current) return
    const ctx = e.currentTarget.getContext('2d')!
    const { x, y } = posicao(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  function terminar() {
    if (!desenhando.current) return
    desenhando.current = false
    setVazia(false)
    aoMudar(canvasRef.current!.toDataURL('image/png'))
  }

  function limpar() {
    const canvas = canvasRef.current!
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
    setVazia(true)
    aoMudar(null)
  }

  return (
    <div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="h-44 w-full touch-none rounded-lg border-2 border-dashed border-zinc-300 bg-white dark:border-zinc-600"
          onPointerDown={iniciar}
          onPointerMove={mover}
          onPointerUp={terminar}
          onPointerLeave={terminar}
        />
        {vazia && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-zinc-400">
            ✍️ Cliente, assine aqui
          </span>
        )}
        <div className="pointer-events-none absolute bottom-8 left-6 right-6 border-b border-zinc-300" />
      </div>
      <button type="button" onClick={limpar} className="btn-secundario mt-2 text-sm">Limpar assinatura</button>
    </div>
  )
}
