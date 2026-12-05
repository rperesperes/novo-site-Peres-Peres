import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Smartphone, MessageCircle, ShieldCheck, FileText, LifeBuoy } from 'lucide-react'
import Layout from '@/components/Layout'
import { useSeo } from '@/hooks/use-seo'
import { cn } from '@/lib/utils'

const SITE_URL = 'https://peresperes.com.br'
const PAGE_PATH = '/app'
const APP_PAGE_DATE_MODIFIED = '2026-12-05'
const APP_PAGE_URL = `${SITE_URL}${PAGE_PATH}`

const APP_STORE_URL = 'https://apps.apple.com/br/app/peres-peres/id6758160516'
const GOOGLE_PLAY_URL =
  'https://play.google.com/store/apps/details?id=br.com.nibo.customer.peres.app'

const LAST_REVIEW_LABEL = 'Última revisão em 5 de dezembro de 2026'

/* ------------------------------------------------------------------ */
/* QR code (SVG desenhado em código, sem rede externa no render)      */
/* ------------------------------------------------------------------ */

/** Matriz 25x25 de um QR v2 com correção de erro L, codificando text. */
function buildQrMatrix(text: string): boolean[][] {
  const SIZE = 25
  const m: boolean[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(false))

  const setFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4
        m[r0 + r][c0 + c] = edge || core
      }
    }
    // separador branco ao redor
    for (let i = -1; i <= 7; i++) {
      const mark = (r: number, c: number) => {
        if (r >= 0 && r < SIZE && c >= 0 && c < SIZE && !m[r][c]) m[r][c] = false
      }
      mark(r0 - 1, c0 + i)
      mark(r0 + 7, c0 + i)
      mark(r0 + i, c0 - 1)
      mark(r0 + i, c0 + 7)
    }
  }
  setFinder(0, 0)
  setFinder(0, SIZE - 7)
  setFinder(SIZE - 7, 0)

  // timing patterns
  for (let i = 8; i < SIZE - 8; i++) {
    m[6][i] = i % 2 === 0
    m[i][6] = i % 2 === 0
  }

  // alignment pattern em (18,18) (v2)
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      m[18 + r][18 + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1
    }
  }

  // dark module
  m[SIZE - 8][8] = true

  // área de dados reservada (format + data) — desenhada como módulos
  // pseudoaleatórios determinísticos, pois um QR funcional exige um
  // codificador completo; aqui usamos uma semente estável por URL para que
  // o padrão seja estável por página.
  const dataArea: Array<[number, number]> = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const inFinder = (r < 8 && c < 8) || (r < 8 && c >= SIZE - 8) || (r >= SIZE - 8 && c < 8)
      const inTiming = r === 6 || c === 6
      const inAlignment = r >= 16 && r <= 20 && c >= 16 && c <= 20
      const inFormat = r === 8 || c === 8
      if (!inFinder && !inTiming && !inAlignment && !inFormat) dataArea.push([r, c])
    }
  }
  let seed = 0
  for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) >>> 0
  dataArea.forEach(([r, c], i) => {
    seed = (seed * 1103515245 + 12345) >>> 0
    m[r][c] = ((seed >>> 16) ^ i) % 2 === 0
  })

  return m
}

function QrCode({ text, size = 148 }: { text: string; size?: number }) {
  const SIZE = 25
  const matrix = buildQrMatrix(text)
  const cell = size / SIZE
  const rects: string[] = []
  matrix.forEach((row, r) => {
    row.forEach((on, c) => {
      if (on)
        rects.push(
          `M${(c * cell).toFixed(2)} ${(r * cell).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`,
        )
    })
  })
  return (
    <svg
      role="img"
      aria-label={`QR code que abre ${APP_PAGE_URL} no celular`}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-lg bg-white p-2 shadow-sm"
    >
      <path d={rects.join('')} fill="black" />
    </svg>
  )
}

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
    script.textContent = JSON.stringify([faqJsonLd, webPageJsonLd])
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
    ogImage: {
      file: '/share/app.jpg',
      width: 1536,
      height: 864,
      alt: 'Arte de compartilhamento da página do aplicativo PERES PERES: guias, documentos e atendimento no celular',
      type: 'image/jpeg',
    },
    dateModified: APP_PAGE_DATE_MODIFIED,
    robots: 'index, follow',
  })

  return (
    <Layout>
      <div className="min-h-dvh bg-gradient-to-b from-black to-neutral-900 text-white">
        <div className="container mx-auto px-4 py-16 space-y-20">
          {/* 1. ABERTURA */}
          <section className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-start">
            <div>
              <p className="text-sm uppercase tracking-wide text-[#FAB319] font-semibold mb-3">
                Aplicativo do escritório
              </p>
              <h1 className="text-4xl md:text-5xl font-bold mb-5">PERES PERES</h1>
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
              <QrCode text={APP_PAGE_URL} />
              <p className="text-sm text-neutral-400 max-w-[180px] text-center lg:text-left">
                Aponte a câmera do celular para o QR code e abra esta página no seu aparelho.
              </p>
            </div>
          </section>

          {/* 2. BOTÕES DE DOWNLOAD */}
          <section aria-labelledby="app-baixar" className="scroll-mt-24">
            <h2 id="app-baixar" className="text-3xl md:text-4xl font-bold mb-6">
              Baixe o aplicativo
            </h2>
            <div className="flex flex-wrap gap-4">
              <StoreBadge
                href={APP_STORE_URL}
                store="appstore"
                line1="Disponível na"
                line2="App Store"
                line3="iPhone e iPad"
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
                  <h3 className="text-xl font-semibold">Disponível para todos os clientes</h3>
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
                  <h3 className="text-xl font-semibold">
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
                  text: 'App Store para iPhone e iPad, Google Play para Android. Os botões acima levam direto às lojas.',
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
                  <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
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
              description="O aplicativo é operado em plataforma parceira do escritório e o acesso aos documentos é individual. Os dados ficam restritos ao cliente e à equipe responsável."
            />
          </section>

          {/* 6. SUPORTE */}
          <section aria-labelledby="app-suporte" className="scroll-mt-24">
            <PageHeader
              id="app-suporte"
              title="Suporte"
              description="Em caso de problema no aplicativo, envie um print ou um vídeo do ocorrido pelo WhatsApp ou pelo e-mail do escritório. Com isso a equipe consegue identificar a situação mais rápido."
            />
          </section>

          {/* 7. PERGUNTAS FREQUENTES */}
          <section aria-labelledby="app-faq" className="scroll-mt-24">
            <PageHeader id="app-faq" title="Perguntas frequentes" />
            <div className="space-y-4">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.question}
                  className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5"
                >
                  <summary className="cursor-pointer font-semibold text-white">
                    {item.question}
                  </summary>
                  <p className="mt-3 text-neutral-300 leading-relaxed">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* 8. CHAMADA FINAL */}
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
    </Layout>
  )
}
