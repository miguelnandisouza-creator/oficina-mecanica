// Botões "Copiar link" e "Enviar pelo WhatsApp"
import { useState } from 'react'
import { linkWhatsApp } from '../data'
import { copiarTexto } from '../utils/copiar'

export default function CompartilharLink({ link, telefone, mensagem }: { link: string; telefone: string; mensagem: string }) {
  const [copiado, setCopiado] = useState(false)

  async function copiar() {
    if (await copiarTexto(link)) {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } else {
      prompt('Copie o link:', link)
    }
  }

  return (
    <div className="space-y-2">
      <input readOnly className="campo font-mono text-sm" value={link} onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secundario flex-1" onClick={copiar}>
          {copiado ? '✓ Copiado!' : '📋 Copiar link'}
        </button>
        <a className="btn flex-1 bg-[#25D366] text-white hover:brightness-95" target="_blank" rel="noreferrer"
          href={linkWhatsApp(telefone, mensagem)}>
          💬 Enviar pelo WhatsApp
        </a>
      </div>
    </div>
  )
}
