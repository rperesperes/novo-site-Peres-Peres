import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSeo } from '@/hooks/use-seo'
import { SITE_INFO } from '@/lib/data'

/**
 * Página de agradecimento pós-envio do formulário de contato (/obrigado).
 * Não deve ser indexada: a página só existe para quem acabou de enviar a
 * mensagem, então recebe meta robots noindex, nofollow e fica fora do
 * sitemap.xml.
 */
export default function Obrigado() {
  useSeo({
    title: 'Recebemos sua mensagem | PERES PERES Consultoria & Contabilidade',
    description:
      'Recebemos a sua mensagem enviada pelo formulário de contato da PERES PERES Consultoria & Contabilidade. Nossa equipe responde em até 15 dias.',
    canonical: 'https://peresperes.com.br/obrigado',
    ogTitle: 'Recebemos sua mensagem',
    ogDescription:
      'Recebemos a sua mensagem enviada pelo formulário de contato da PERES PERES Consultoria & Contabilidade. Nossa equipe responde em até 15 dias.',
    robots: 'noindex, nofollow',
  })

  useEffect(() => {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      url: 'https://peresperes.com.br/obrigado',
      name: 'Recebemos sua mensagem | PERES PERES Consultoria & Contabilidade',
      description:
        'Confirmação de recebimento da mensagem enviada pelo formulário de contato da PERES PERES Consultoria & Contabilidade.',
    }
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'webpage-jsonld-obrigado'
    script.textContent = JSON.stringify(jsonLd)
    document.head.appendChild(script)
    return () => {
      document.head.removeChild(script)
    }
  }, [])

  return (
    <div className="py-12 md:py-20 bg-background min-h-screen text-foreground">
      <div className="container mx-auto px-4 max-w-3xl">
        <nav
          aria-label="Trilha de navegação"
          className="flex items-center gap-2 text-xs md:text-sm text-neutral-500 mb-8"
        >
          <Link to="/" className="hover:text-black transition-colors">
            Início
          </Link>
        </nav>

        <section
          aria-labelledby="obrigado-titulo"
          className="border border-neutral-200 bg-white rounded-xl p-8 md:p-12 shadow-sm text-center"
        >
          <div className="flex justify-center mb-6">
            <div className="p-3 rounded-full bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" aria-hidden="true" />
            </div>
          </div>

          <h1 id="obrigado-titulo" className="text-3xl md:text-4xl font-bold text-black mb-4">
            Recebemos sua mensagem
          </h1>

          <p className="text-base md:text-lg text-neutral-700 leading-relaxed mb-4">
            Obrigado pelo contato. A sua mensagem enviada pelo formulário da página Fale Conosco
            chegou à equipe da PERES PERES Consultoria & Contabilidade.
          </p>

          <p className="text-base md:text-lg text-neutral-700 leading-relaxed mb-8">
            A nossa equipe analisa cada solicitação com cuidado e responde em até 15 dias. Se
            preferir falar agora,{' '}
            <a href={SITE_INFO.whatsappUrl} className="underline text-black hover:no-underline">
              chame no WhatsApp
            </a>{' '}
            ou ligue para (61) 3686-1689.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              className="bg-black hover:bg-neutral-800 text-white font-semibold h-11 px-6"
            >
              <Link to="/">Voltar à página inicial</Link>
            </Button>
          </div>

          <p className="text-xs text-neutral-500 mt-8">
            PERES PERES Consultoria & Contabilidade, com responsabilidade técnica de Rafael Peres
            Peres Nunes Altoé, CRC 027704.
          </p>
        </section>
      </div>
    </div>
  )
}
