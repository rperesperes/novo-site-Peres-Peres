import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Smartphone, MessageCircle, ShieldCheck, FileText, LifeBuoy } from 'lucide-react'
import appQrImage from '@/assets/qdcodeappperesperes-248c3.png'
import { useSeo } from '@/hooks/use-seo'
import { SegmentFaq } from '@/components/SegmentFaq'
import { AppShortsVideo } from '@/components/AppShortsVideo'
import { cn } from '@/lib/utils'

const SITE_URL = 'https://peresperes.com.br'
const PAGE_PATH = '/app'
const APP_PAGE_DATE_MODIFIED = '2026-12-05'
const APP_PAGE_URL = `${SITE_URL}${PAGE_PATH}`
const APP_QR_LINK_URL = 'https://onelink.to/hhmy3w'

const APP_STORE_URL = 'https://apps.apple.com/br/app/peres-peres/id6758160516'
const GOOGLE_PLAY_URL =
  'https://play.google.com/store/apps/details?id=br.com.nibo.customer.peres.app'

const LAST_REVIEW_LABEL = 'Última revisão em 5 de dezembro de 2026'

/* ------------------------------------------------------------------ */
/* Selos oficiais das lojas (SVG próprios, sem CDN externa)           */
/* ------------------------------------------------------------------ */

function AppleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  )
}

function PlayStoreLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M3.6 1.8 13.7 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1z" />
      <path fill="#FBBC04" d="M16.9 8.8 5.2 1.6c-.5-.3-1-.3-1.6-.1L13.7 12l3.2-3.2z" />
      <path fill="#34A853" d="M16.9 15.2 13.7 12l-10.1 10.2c.6.2 1.1.2 1.6-.1l11.7-7.2z" />
      <path fill="#4285F4" d="m20.4 10.7-3.5-1.9-3.2 3.2 3.2 3.2 3.5-1.9c1-.6 1-2 0-2.6z" />
    </svg>
  )
}

function StoreBadge({
  href,
  store,
  line1,
  line2,
  line3,
  className,
}: {
  href: string
  store: 'appstore' | 'googleplay'
  line1: string
  line2: string
  line3: string
  className?: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center gap-3 rounded-lg border border-white/25 bg-black px-4 py-2 text-white transition-colors hover:border-white/50',
        className,
      )}
      aria-label={`${line2}, ${line3}`}
    >
      {store === 'appstore' ? (
        <AppleLogo className="h-7 w-7 shrink-0" />
      ) : (
        <PlayStoreLogo className="h-7 w-7 shrink-0" />
      )}
      <span className="flex flex-col leading-tight">
        <span className="text-[10px] uppercase tracking-wide text-neutral-300">{line1}</span>
        <span className="text-base font-semibold">{line2}</span>
        <span className="text-[10px] text-neutral-400">{line3}</span>
      </span>
    </a>
  )
}

/* ------------------------------------------------------------------ */
/* Página                                                             */
/* ------------------------------------------------------------------ */

const FAQ_ITEMS = [
  {
    question: 'O uso do aplicativo é obrigatório?',
    answer:
      'Não. O aplicativo é uma opção de comodidade e o uso é totalmente opcional. Todos os canais de atendimento continuam ativos, incluindo WhatsApp com grupo de acompanhamento mensal, e-mail, videochamada e reunião presencial, conforme cada contratação.',
  },
  {
    question: 'O aplicativo substitui o WhatsApp e o e-mail?',
    answer:
      'Não. O app reúne guias, documentos e atendimento em um só lugar, mas os canais tradicionais seguem funcionando normalmente. Você escolhe por onde falar com a equipe.',
  },
  {
    question: 'O aplicativo tem custo?',
    answer:
      'O download é gratuito nas lojas. O acesso depende do plano contratado com o escritório e não substitui nenhum serviço já prestado: é mais uma forma de acompanhar o que já é feito pela equipe.',
  },
  {
    question: 'Como resolver o primeiro acesso ou uma senha esquecida?',
    answer:
      'Os dados de acesso são enviados pelo escritório. Em caso de primeiro acesso ou senha esquecida, fale com a equipe pelos canais de atendimento, pelo WhatsApp ou pelo e-mail, e o acesso será liberado novamente.',
  },
  {
    question: 'Quem dentro do escritório vê os documentos enviados?',
    answer:
      'O acesso aos documentos é individual e os dados ficam restritos ao cliente e à equipe responsável pelo atendimento da empresa.',
  },
  {
    question: 'Se eu deixar de usar o aplicativo, perco os documentos?',
    answer:
      'Não. Os documentos enviados e recebidos permanecem guardados no arquivo permanente da contabilidade, independentemente do uso do aplicativo.',
  },
  {
    question: 'O aplicativo funciona no iPad?',
    answer:
      'Na App Store, o aplicativo está classificado para iPhone. No iPad, a navegação pela página de download com o navegador do aparelho também leva às lojas, mas a experiência oficial do aplicativo é no iPhone e no Android.',
  },
]

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_ITEMS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
}

const webPageJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Aplicativo PERES PERES',
  url: APP_PAGE_URL,
  dateModified: APP_PAGE_DATE_MODIFIED,
}

/**
 * Conteúdo do JSON-LD da página (FAQPage + WebPage), exportado para o
 * prerender injetar no HTML estático: o useEffect não roda no servidor.
 */
export const APP_PAGE_JSONLD_CONTENT = JSON.stringify([faqJsonLd, webPageJsonLd])

function PageHeader({
  id,
  title,
  description,
}: {
  id: string
  title: string
  description?: string
}) {
  return (
    <div id={id} className="mb-6 scroll-mt-24">
      <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">{title}</h2>
      {description && <p className="text-lg text-neutral-300">{description}</p>}
    </div>
  )
}

export default function AppPage() {
  useEffect(() => {
    // JSON-LD de FAQPage + WebPage com dateModified
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'app-page-jsonld'
    script.textContent = APP_PAGE_JSONLD_CONTENT
    document.head.appendChild(script)
    return () => {
      document.head.removeChild(script)
    }
  }, [])

  useSeo({
    title: 'Aplicativo PERES PERES: guias, documentos e atendimento no celular',
    description:
      'Aplicativo oficial da PERES PERES Consultoria & Contabilidade: guias e pagamentos, envio de documentos, arquivo permanente, atendimento e mais, direto do celular. Uso opcional; canais tradicionais seguem ativos.',
    canonical: APP_PAGE_URL,
    ogTitle: 'Aplicativo PERES PERES: guias, documentos e atendimento no celular',
    ogDescription:
      'Guias, documentos e atendimento do escritório em um só lugar, com uso opcional e todos os canais tradicionais ativos.',
    dateModified: APP_PAGE_DATE_MODIFIED,
    robots: 'index, follow',
  })

  return (
    <div className="min-h-dvh font-sans">
      <div className="bg-gradient-to-b from-black to-neutral-900 text-white">
        <div className="container mx-auto px-4 py-16 space-y-20">
          {/* 1. ABERTURA */}
          <section className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-start">
            <div>
              <p className="text-sm uppercase tracking-wide text-[#FAB319] font-semibold mb-3">
                Aplicativo do escritório
              </p>
              <h1 className="text-4xl md:text-5xl font-bold mb-5 text-white">PERES PERES</h1>
              <p className="text-xl text-neutral-300 max-w-2xl mb-6">
                O aplicativo do escritório reúne em um só lugar as guias, os documentos e o
                atendimento da PERES PERES Consultoria &amp; Contabilidade, direto do seu celular.
              </p>
              <div className="rounded-xl border border-[#FAB319]/40 bg-[#FAB319]/10 p-5 max-w-2xl">
                <p className="text-neutral-200 leading-relaxed">
                  O uso do aplicativo é opcional. Ele é mais uma opção de comodidade e todos os
                  canais continuam ativos, incluindo WhatsApp com grupo de acompanhamento mensal,
                  e-mail, videochamada e reunião presencial, conforme cada contratação.
                </p>
              </div>
            </div>
            <div className="flex lg:flex-col items-center gap-6 rounded-xl border border-neutral-800 bg-neutral-900/60 p-6">
              <a
                href={APP_QR_LINK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-lg bg-white p-3 shadow-sm transition-opacity hover:opacity-90"
                aria-label="Abrir o link do aplicativo da PERES PERES no celular"
              >
                <img
                  src={appQrImage}
                  alt={`QR code que abre o link do aplicativo (${APP_QR_LINK_URL}) no celular`}
                  width={148}
                  height={148}
                  className="h-[148px] w-[148px] object-contain"
                  loading="lazy"
                />
              </a>
              <p className="text-sm text-neutral-400 max-w-[180px] text-center lg:text-left">
                Aponte a câmera do celular para o QR code: ele abre o link do aplicativo no
                navegador do aparelho.
              </p>
            </div>
          </section>

          {/* 2. BOTÕES DE DOWNLOAD */}
          <section aria-labelledby="app-baixar" className="scroll-mt-24">
            <h2 id="app-baixar" className="text-3xl md:text-4xl font-bold mb-6 text-white">
              Baixe o aplicativo
            </h2>
            <div className="flex flex-wrap gap-4">
              <StoreBadge
                href={APP_STORE_URL}
                store="appstore"
                line1="Disponível na"
                line2="App Store"
                line3="iPhone"
              />
              <StoreBadge
                href={GOOGLE_PLAY_URL}
                store="googleplay"
                line1="Disponível no"
                line2="Google Play"
                line3="Android"
              />
            </div>
          </section>

          {/* 2B. VÍDEO CURTO (Shorts vertical, carregado ao entrar na tela) */}
          <section aria-labelledby="app-video" className="scroll-mt-24">
            <PageHeader
              id="app-video"
              title="Veja o app funcionando em um minuto"
              description="Um vídeo curto na vertical, para ver o aplicativo do escritório antes de baixar."
            />
            <AppShortsVideo />
            <p className="mt-6 text-center text-neutral-300">
              O aplicativo do escritório funciona sobre uma plataforma parceira.
            </p>
          </section>

          {/* 3. O QUE O CLIENTE RESOLVE NO APP */}
          <section aria-labelledby="app-recursos" className="scroll-mt-24">
            <PageHeader
              id="app-recursos"
              title="O que você resolve no aplicativo"
              description="Os recursos abaixo se dividem entre o que está disponível para todos os clientes e o que depende da configuração do plano."
            />
            <div className="grid gap-8 md:grid-cols-2">
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6">
                <div className="flex items-center gap-3 mb-5">
                  <Smartphone className="h-6 w-6 text-[#FAB319]" />
                  <h3 className="text-xl font-semibold text-white">
                    Disponível para todos os clientes
                  </h3>
                </div>
                <ul className="space-y-4 text-neutral-300 list-disc list-inside">
                  <li>
                    <strong className="text-white">Guias e pagamentos:</strong> consulta das guias
                    mensais de impostos e encargos (PIS, Cofins, FGTS, Simples, MEI e parcelas),
                    cópia do código de barras, marcação de guia como paga, anexo de comprovante e
                    recálculo automático de guia vencida.
                  </li>
                  <li>
                    <strong className="text-white">Envio de documentos:</strong> foto ou upload
                    direto pelo celular.
                  </li>
                  <li>
                    <strong className="text-white">
                      Documentos recebidos e arquivo permanente:
                    </strong>{' '}
                    arquivos enviados pela contabilidade que não têm controle de pagamento, como
                    recibo de funcionário e programação de férias, além do acesso ao arquivo
                    permanente.
                  </li>
                  <li>
                    <strong className="text-white">Atendimento e notificações:</strong> conversa com
                    a equipe, acompanhamento de pendências de meses anteriores e alertas de
                    vencimento.
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6">
                <div className="flex items-center gap-3 mb-5">
                  <ShieldCheck className="h-6 w-6 text-[#FAB319]" />
                  <h3 className="text-xl font-semibold text-white">
                    Depende da configuração do plano{' '}
                    <span className="block text-sm font-normal text-neutral-400 mt-1">
                      Estes recursos não estão disponíveis para todos os clientes.
                    </span>
                  </h3>
                </div>
                <ul className="space-y-4 text-neutral-300 list-disc list-inside">
                  <li>
                    <strong className="text-white">Emissão de notas fiscais</strong> pelo celular,
                    quando o plano do cliente contempla esse recurso.
                  </li>
                  <li>
                    <strong className="text-white">
                      Conexão de contas bancárias por Open Finance
                    </strong>{' '}
                    para consulta de extratos, quando ativada para a conta.
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* 4. COMO COMEÇAR */}
          <section aria-labelledby="app-como-comecar" className="scroll-mt-24">
            <PageHeader id="app-como-comecar" title="Como começar" />
            <ol className="grid gap-6 md:grid-cols-3">
              {[
                {
                  title: '1. Baixe pela loja do seu celular',
                  text: 'App Store para iPhone, Google Play para Android. Os botões acima levam direto às lojas.',
                },
                {
                  title: '2. Entre com os dados enviados pelo escritório',
                  text: 'Os dados de acesso são enviados pela equipe da PERES PERES Consultoria & Contabilidade.',
                },
                {
                  title: '3. Primeiro acesso ou senha esquecida',
                  text: 'Fale com a equipe pelos canais de atendimento, pelo WhatsApp ou pelo e-mail, e o acesso será liberado.',
                },
              ].map((step) => (
                <li
                  key={step.title}
                  className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6"
                >
                  <h3 className="font-semibold text-lg mb-2 text-white">{step.title}</h3>
                  <p className="text-neutral-300 text-sm leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* 5. SEGURANÇA E PRIVACIDADE */}
          <section aria-labelledby="app-seguranca" className="scroll-mt-24">
            <PageHeader
              id="app-seguranca"
              title="Segurança e privacidade"
              description="O aplicativo é operado em plataforma parceira do escritório e o suporte técnico do aplicativo é prestado pelos canais do próprio escritório. O acesso aos documentos é individual e os dados ficam restritos ao cliente e à equipe responsável."
            />
            <p className="text-lg text-neutral-300 max-w-3xl">
              Os dados pessoais tratados pelo aplicativo estão descritos na{' '}
              <Link
                to="/politica-de-privacidade"
                className="text-[#FAB319] underline underline-offset-4 hover:text-[#e0a116]"
              >
                política de privacidade do site
              </Link>
              , que informa quais dados são coletados, como são usados e quais são os direitos do
              titular.
            </p>
          </section>

          {/* 6. SUPORTE */}
          <section aria-labelledby="app-suporte" className="scroll-mt-24">
            <PageHeader
              id="app-suporte"
              title="Suporte"
              description="Procurou o suporte da loja de aplicativos? Para o aplicativo do escritório, fale direto com a equipe da PERES PERES Consultoria & Contabilidade, que é quem atende. Em caso de problema, envie um print ou um vídeo do ocorrido pelo WhatsApp ou pelo e-mail do escritório: com isso a equipe identifica a situação mais rápido."
            />
          </section>

          {/* 7. CHAMADA FINAL */}
          <section
            aria-labelledby="app-chamada-final"
            className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-8 scroll-mt-24"
          >
            <PageHeader
              id="app-chamada-final"
              title="Baixe o aplicativo ou fale com o escritório"
              description="Já é cliente? Baixe o aplicativo e acesse suas guias e documentos. Ainda não é cliente? Fale com a equipe da PERES PERES Consultoria & Contabilidade."
            />
            <div className="flex flex-wrap gap-4">
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FAB319] px-6 py-3 font-semibold text-black transition-colors hover:bg-[#e0a116]"
              >
                <AppleLogo className="h-5 w-5" /> Baixar na App Store
              </a>
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FAB319] px-6 py-3 font-semibold text-black transition-colors hover:bg-[#e0a116]"
              >
                <PlayStoreLogo className="h-5 w-5" /> Baixar no Google Play
              </a>
              <Link
                to="/contato"
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-6 py-3 font-semibold text-white transition-colors hover:border-[#FAB319]"
              >
                <MessageCircle className="h-5 w-5" /> Falar com o escritório
              </Link>
            </div>
            <p className="mt-8 flex items-center gap-2 text-sm text-neutral-400">
              <FileText className="h-4 w-4 shrink-0" />
              {LAST_REVIEW_LABEL}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-neutral-400">
              <LifeBuoy className="h-4 w-4 shrink-0" />
              Suporte técnico: WhatsApp ou e-mail do escritório.
            </p>
          </section>
        </div>
      </div>

      {/* 8. PERGUNTAS FREQUENTES (padrão SegmentFaq das demais páginas) */}
      <SegmentFaq heading="Dúvidas frequentes sobre o aplicativo" items={FAQ_ITEMS} />
    </div>
  )
}
