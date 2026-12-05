import { useEffect, useRef, useState } from 'react'

const SHORTS_EMBED_URL =
  'https://www.youtube-nocookie.com/embed/0tbj3JbbeHI?rel=0&modestbranding=1&playsinline=1&fs=0&iv_load_policy=3'

/**
 * Shorts vertical (9:16) do YouTube. O iframe só é montado quando o bloco
 * entra na tela, sem autoplay: o vídeo começa apenas se a pessoa der play.
 *
 * O sandbox permite scripts (o próprio player precisa deles), popups para o
 * botão "Assistir no YouTube" continuar abrindo em janela separada, e não
 * permite allow-top-navigation nem allow-popups-to-escape-sandbox: nenhum
 * clique dentro do player consegue trocar a página inteira por engano.
 */
export function AppShortsVideo() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const node = containerRef.current
    if (!node || isVisible) return
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [isVisible])

  return (
    <div
      ref={containerRef}
      className="mx-auto w-full max-w-[360px] aspect-[9/16] overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900"
    >
      {isVisible && (
        <iframe
          src={SHORTS_EMBED_URL}
          title="Vídeo curto do aplicativo do escritório, em formato vertical"
          className="h-full w-full border-0"
          allow="encrypted-media; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        />
      )}
    </div>
  )
}
