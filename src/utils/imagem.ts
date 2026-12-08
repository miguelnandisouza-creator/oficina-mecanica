// Comprime fotos ANTES de salvar: uma foto de celular (4 MB) vira ~150 KB.
// Isso deixa o banco leve e o sistema rápido.

export function comprimirImagem(arquivo: File, ladoMaximo = 1280, qualidade = 0.7): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => {
      // Calcula o novo tamanho mantendo a proporção
      let { width: l, height: a } = img
      if (l > a && l > ladoMaximo) { a = Math.round((a * ladoMaximo) / l); l = ladoMaximo }
      else if (a > ladoMaximo) { l = Math.round((l * ladoMaximo) / a); a = ladoMaximo }

      // Desenha num "quadro" (canvas) menor e exporta como JPEG
      const canvas = document.createElement('canvas')
      canvas.width = l
      canvas.height = a
      canvas.getContext('2d')!.drawImage(img, 0, 0, l, a)
      URL.revokeObjectURL(url)
      resolver(canvas.toDataURL('image/jpeg', qualidade))
    }
    img.onerror = () => { URL.revokeObjectURL(url); rejeitar(new Error('Não foi possível ler a imagem.')) }
    img.src = url
  })
}
