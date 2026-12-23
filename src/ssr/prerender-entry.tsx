/**
 * Entry de pré-renderização estática (SSR) do site PERES PERES.
 *
 * NÃO é importado pelo app do navegador: é consumido apenas por
 * scripts/prerender.mjs, que executa este módulo dentro do Vite
 * (ssrLoadModule) para gerar o HTML estático de cada rota principal.
 *
 * Como o useSeo e os JSON-LDs das páginas rodam em useEffect (que não roda
 * no servidor), este módulo também expõe a tabela de SEO por rota, com os
 * MESMOS valores definidos em cada página, para o prerender injetar no
 * <head> do HTML gerado.
 */
import { Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { AppRoutes } from '@/AppRoutes'
import { DEFAULT_SHARE_IMAGE, ShareImage } from '@/share/share-image'
import { buildVigenciaScript, prefetchVigenciaMap, setVigenciaMap } from '@/lib/vigenciaIndices'

// Dependência do prebuild (scripts/share-art-jpeg.cjs, etapa de entrega JPEG
// das artes de compartilhamento). O instalador da plataforma detecta
// dependências a partir dos imports no código, e scripts .cjs de prebuild não
// são analisados por ele; este módulo roda só no servidor (prerender), nunca
// vai ao bundle do navegador e mantém a dependência declarada.
import 'jimp'

/**
 * Imagem de compartilhamento social da rota (og:image). Quando a rota ganha
 * arte própria, basta trocar o valor de ogImage dela por { file:
 * '/share/nome.jpg', width: X, height: Y, alt: '...', type: 'image/jpeg' } e
 * colocar o arquivo em public/share/ mantendo o resto da tabela igual.
 */
const ogImageDefault = (): ShareImage => DEFAULT_SHARE_IMAGE

export interface PrerenderedPage {
  /** HTML renderizado do corpo da rota (para dentro de <div id="root">). */
  html: string
  /** Valores que o useSeo da página define no navegador. */
  seo: {
    title: string
    description: string
    canonical: string
    dateModified?: string
    robots?: string
  }
  /** Etiquetas de compartilhamento social (og:*) da página. */
  share: { ogTitle: string; ogDescription: string; ogUrl: string; ogImage: ShareImage }
  /** Caminhos dos JSON-LDs extras que a página registra via useEffect. */
  jsonLdIds: string[]
}

export const ROUTES = [
  '/',
  '/servicos',
  '/mei-completo',
  '/sobre',
  '/profissoes-regulamentadas/advogados',
  '/profissoes-regulamentadas/medicos',
  '/profissoes-regulamentadas/psicologos',
  '/profissoes-regulamentadas/engenheiros',
  '/profissoes-regulamentadas/arquitetos',
  '/contabilidade-para-agencias-de-publicidade',
  '/contabilidade-para-educacao-e-treinamentos',
  '/contabilidade-para-ecommerce',
  '/contabilidade-para-startups-e-tech',
  '/contabilidade-para-clinicas-medicas',
  '/contabilidade-para-agencias-de-viagem',
  '/holdings-familiares-e-patrimoniais',
  '/reforma-tributaria',
  '/casos',
  '/recursos',
  '/politica-de-privacidade',
  '/contato',
  '/trabalhe-conosco',
  '/entrar',
  '/obrigado',
  '/servicos/certificado-digital',
  '/servicos/registro-de-marcas',
  '/servicos/inteligencia-financeira',
  '/perdao-divida-mei',
  '/app',
  '/calculadoras',
  '/calculadoras/fator-r',
  '/calculadoras/simples-nacional-ou-lucro-presumido',
  '/calculadoras/custo-de-funcionario-clt',
  '/calculadoras/pj-ou-clt',
  '/calculadoras/simples-nacional-hibrido',
  '/calculadoras/juros-de-mora-de-tributos',
  '/calculadoras/irpf-e-restituicao',
  '/calculadoras/juros-de-financiamento',
  '/calculadoras/pro-labore-ou-dividendos',
] as const

/**
 * Mesma tabela de SEO das páginas (useSeo é useEffect, invisível no SSR).
 * Mantenha em sincronia com o useSeo de cada página; o prerender falha o
 * build se os valores de canonical divergirem do que a página define.
 */
const SEO_BY_ROUTE: Record<
  string,
  {
    title: string
    description: string
    canonical: string
    /** Compartilhamento social: OBRIGATÓRIO por rota (o build falha sem ele). */
    ogTitle: string
    ogDescription: string
    /** Imagem de compartilhamento (og:image) da rota, com dimensões, alt e tipo. */
    ogImage: ShareImage
    /** Data da última revisão do conteúdo, ISO 8601 (sincronizada com o useSeo). */
    dateModified?: string
    /** Diretiva robots (ex. "noindex, nofollow") de páginas não indexáveis. */
    robots?: string
  }
> = {
  '/': {
    title: 'PERES PERES Consultoria & Contabilidade em Brasília',
    description:
      'Contabilidade consultiva e estratégica para empresas, de Brasília para todo o Brasil. Responsável Rafael Peres Peres Nunes Altoé (CRC 027704).',
    canonical: 'https://peresperes.com.br/',
    ogTitle: 'PERES PERES Consultoria & Contabilidade em Brasília',
    ogDescription:
      'Contabilidade consultiva e estratégica para empresas, de Brasília para todo o Brasil. Responsável Rafael Peres Peres Nunes Altoé (CRC 027704).',
    ogImage: ogImageDefault(),
  },
  '/servicos': {
    title: 'Serviços Contábeis e Tributários | PERES PERES Consultoria & Contabilidade',
    description:
      'Conheça os serviços da PERES PERES Consultoria & Contabilidade em Brasília: consultoria tributária, recuperação de créditos, consultoria trabalhista, societária e planos de acompanhamento mensal.',
    canonical: 'https://peresperes.com.br/servicos',
    ogTitle: 'Serviços de Contabilidade Consultiva',
    ogDescription:
      'Serviços de contabilidade consultiva em Brasília e em todo o Brasil, com consultoria tributária, recuperação de créditos, área trabalhista e societária.',
    ogImage: {
      file: '/share/servicos.jpg',
      width: 1536,
      height: 864,
      alt: 'Arte de compartilhamento da página Serviços Contábeis: consultoria, créditos e planejamento tributário',
      type: 'image/jpeg',
    },
  },
  '/mei-completo': {
    title: 'MEI Completo | PERES PERES Consultoria & Contabilidade',
    description:
      'Abertura, obrigações em dia e dúvidas respondidas por quem entende. Apoio para crescer ou para sair do MEI, com contador responsável técnico por trás de cada entrega. PERES PERES Consultoria & Contabilidade.',
    canonical: 'https://peresperes.com.br/mei-completo',
    ogTitle: 'MEI Completo: obrigações em dia e dúvidas respondidas',
    ogDescription:
      'Abertura, obrigações em dia e dúvidas respondidas por quem entende. Apoio para crescer ou para sair do MEI, com contador responsável técnico por trás de cada entrega.',
    ogImage: ogImageDefault(),
  },
  '/sobre': {
    title: 'Sobre Nós e Equipe Técnica | PERES PERES Consultoria & Contabilidade',
    description:
      'Conheça a história e o corpo técnico da PERES PERES Consultoria & Contabilidade em Brasília, sob responsabilidade de Rafael Peres Peres Nunes Altoé (CRC 027704).',
    canonical: 'https://peresperes.com.br/sobre',
    ogTitle: 'Sobre a PERES PERES',
    ogDescription:
      'A história e o corpo técnico da PERES PERES Consultoria & Contabilidade em Brasília, sob responsabilidade de Rafael Peres Peres Nunes Altoé, CRC 027704.',
    ogImage: ogImageDefault(),
  },
  '/profissoes-regulamentadas/advogados': {
    title: 'Contabilidade para Advogados e Escritórios de Advocacia',
    description:
      'Contabilidade para advogados: honorários, retenções, ISS por município e sociedade de advogados, com as regras explicadas sem surpresas no caixa.',
    canonical: 'https://peresperes.com.br/profissoes-regulamentadas/advogados',
    ogTitle: 'Contabilidade para Advogados e Sociedades de Advocacia',
    ogDescription:
      'Contabilidade para advogados e sociedades de advocacia, com honorários, retenções, ISS e regras do regime aplicadas ao dia a dia do escritório.',
    ogImage: ogImageDefault(),
  },
  '/profissoes-regulamentadas/medicos': {
    title: 'Contabilidade para Médicos: Simples, Fator R e Pró-labore',
    description:
      'Contabilidade para médicos: escolha de regime, Fator R, pró-labore e distribuição de lucros, com as regras aplicadas ao dia a dia do consultório.',
    canonical: 'https://peresperes.com.br/profissoes-regulamentadas/medicos',
    ogTitle: 'Contabilidade para Médicos: regime, Fator R e pró-labore',
    ogDescription:
      'Contabilidade para médicos com escolha de regime, Fator R, pró-labore e distribuição de lucros aplicados ao dia a dia do consultório.',
    ogImage: ogImageDefault(),
  },
  '/profissoes-regulamentadas/psicologos': {
    title: 'Contabilidade para Psicólogos: CNAE, Simples e CRP',
    description:
      'Contabilidade para psicólogos: CNAE correto, enquadramento no Simples Nacional e obrigações junto ao CRP, explicados sem juridiquês.',
    canonical: 'https://peresperes.com.br/profissoes-regulamentadas/psicologos',
    ogTitle: 'Contabilidade para Psicólogos',
    ogDescription:
      'Contabilidade para psicólogos que atendem como pessoa jurídica, com CNAE correto, enquadramento no Simples Nacional e obrigações junto ao CRP.',
    ogImage: ogImageDefault(),
  },
  '/profissoes-regulamentadas/engenheiros': {
    title: 'Contabilidade para Engenheiros: CNAE, Fator R e Retenções',
    description:
      'Contabilidade para engenheiros: CNAE, Fator R, retenções em contratos com construtoras e órgãos públicos, com as regras aplicadas à rotina.',
    canonical: 'https://peresperes.com.br/profissoes-regulamentadas/engenheiros',
    ogTitle: 'Contabilidade para Engenheiros e Empresas de Engenharia',
    ogDescription:
      'Contabilidade para engenheiros e empresas de engenharia, com Fator R no Simples, retenções de contratantes e receita por medição aplicadas à rotina.',
    ogImage: ogImageDefault(),
  },
  '/profissoes-regulamentadas/arquitetos': {
    title: 'Contabilidade para Arquitetos: CNAE, Fator R e Retenções',
    description:
      'Contabilidade para arquitetos: CNAE, Factor R, retenções em projetos e responsabilidade técnica, com as regras aplicadas à rotina do escritório.',
    canonical: 'https://peresperes.com.br/profissoes-regulamentadas/arquitetos',
    ogTitle: 'Contabilidade para Arquitetos e Escritórios de Arquitetura',
    ogDescription:
      'Contabilidade para arquitetos e escritórios de arquitetura, com Fator R no Simples, retenções de clientes e receita por projeto aplicadas à rotina.',
    ogImage: ogImageDefault(),
  },
  '/contabilidade-para-agencias-de-publicidade': {
    title: 'Contabilidade para Agências de Publicidade: CNAE e ISS',
    description:
      'Contabilidade para agências de publicidade: CNAE, ISS, retenções de agenciamento e repasses, com as regras aplicadas ao caixa da agência.',
    canonical: 'https://peresperes.com.br/contabilidade-para-agencias-de-publicidade',
    ogTitle: 'Contabilidade para Agências de Publicidade',
    ogDescription:
      'Contabilidade para agências de publicidade, com separação de mídia e comissão, retenções da cadeia criativa e margem por job organizadas no caixa.',
    ogImage: ogImageDefault(),
  },
  '/contabilidade-para-educacao-e-treinamentos': {
    title: 'Contabilidade para Escolas e Cursos: CNAE e Imunidade',
    description:
      'Contabilidade para escolas e cursos: CNAE, imunidade, sazonalidade de matrículas e material didático, com as regras aplicadas à instituição.',
    canonical: 'https://peresperes.com.br/contabilidade-para-educacao-e-treinamentos',
    ogTitle: 'Contabilidade para Escolas e Cursos',
    ogDescription:
      'Contabilidade para escolas e cursos, com enquadramento, imunidade, sazonalidade de matrículas e folha docente tratados em linguagem clara.',
    ogImage: ogImageDefault(),
  },
  '/contabilidade-para-ecommerce': {
    title: 'Contabilidade para E-commerce: Regime, ICMS e Sublimite',
    description:
      'Contabilidade para e-commerce: escolha de regime, ICMS interestadual, ST, DIFAL e sublimite, com as regras aplicadas à operação real da loja.',
    canonical: 'https://peresperes.com.br/contabilidade-para-ecommerce',
    ogTitle: 'Contabilidade para E-commerce',
    ogDescription:
      'Contabilidade para e-commerce e lojas virtuais, com ICMS interestadual, DIFAL, marketplaces, estoque e precificação tratados sem cobranças indevidas.',
    ogImage: ogImageDefault(),
  },
  '/contabilidade-para-startups-e-tech': {
    title: 'Contabilidade para Startups e Tech: CNAE, SaaS e Vesting',
    description:
      'Contabilidade para startups e tech: CNAE, receita recorrente de SaaS, vesting de sócios e incentivos, com as regras aplicadas ao estágio da empresa.',
    canonical: 'https://peresperes.com.br/contabilidade-para-startups-e-tech',
    ogTitle: 'Contabilidade para Startups e Empresas de Tecnologia',
    ogDescription:
      'Contabilidade para startups e empresas de tecnologia, com enquadramento, SaaS, vesting de sócios e números prontos para o investidor.',
    ogImage: ogImageDefault(),
  },
  '/contabilidade-para-clinicas-medicas': {
    title: 'Contabilidade para Clínicas Médicas: Fator R e ISS',
    description:
      'Contabilidade para clínicas médicas: enquadramento, Fator R, ISS, convênios e repasses, com as regras aplicadas à operação da clínica.',
    canonical: 'https://peresperes.com.br/contabilidade-para-clinicas-medicas',
    ogTitle: 'Contabilidade para Clínicas Médicas',
    ogDescription:
      'Contabilidade para clínicas médicas, com Fator R no Simples, equiparação hospitalar, créditos sobre insumos e folha de profissionais em dia.',
    ogImage: ogImageDefault(),
  },
  '/contabilidade-para-agencias-de-viagem': {
    title: 'Contabilidade para Agências de Viagem: CNAE e Câmbio',
    description:
      'Contabilidade para agências de viagem: comissão x repasse, câmbio, pacotes antecipados e cancelamentos, com regras de ISS e de retenção explicadas.',
    canonical: 'https://peresperes.com.br/contabilidade-para-agencias-de-viagem',
    ogTitle: 'Contabilidade para Agências de Viagem',
    ogDescription:
      'Contabilidade para agências de viagem, com separação entre comissão e repasse, câmbio, pacotes antecipados e cancelamentos tratados com regras claras.',
    ogImage: ogImageDefault(),
  },
  '/reforma-tributaria': {
    title: 'Reforma Tributária: o que muda para a sua empresa até 2033',
    description:
      'Cronograma da Reforma Tributária, escolha do Simples para IBS e CBS, split payment e o que fazer em 2026, explicados pela PERES PERES Consultoria & Contabilidade.',
    canonical: 'https://peresperes.com.br/reforma-tributaria',
    ogTitle: 'Reforma Tributária: o que muda para a sua empresa até 2033',
    ogDescription:
      'Cronograma da transição, escolha do Simples para IBS e CBS e os passos de 2026 que definem crédito, preço e caixa da sua empresa nos próximos anos.',
    dateModified: '2026-12-04',
    ogImage: {
      file: '/share/reforma-tributaria.jpg',
      width: 1536,
      height: 864,
      alt: 'Arte de compartilhamento da página Reforma Tributária: o que muda para a sua empresa até 2033',
      type: 'image/jpeg',
    },
  },
  '/casos': {
    title: 'Casos de Sucesso | PERES PERES Consultoria & Contabilidade',
    description:
      'Veja casos reais de consultoria tributária, recuperação de créditos e estruturação societária conduzidos pela PERES PERES Consultoria & Contabilidade.',
    canonical: 'https://peresperes.com.br/casos',
    ogTitle: 'Casos de Sucesso | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Casos reais de consultoria tributária, recuperação de créditos e estruturação societária conduzidos pela PERES PERES Consultoria & Contabilidade.',
    ogImage: ogImageDefault(),
  },
  '/recursos': {
    title: 'Recursos e Materiais Gratuitos | PERES PERES Consultoria & Contabilidade',
    description:
      'Baixe guias, modelos e materiais técnicos sobre tributação, gestão contábil e obrigações fiscais preparados pela PERES PERES Consultoria & Contabilidade.',
    canonical: 'https://peresperes.com.br/recursos',
    ogTitle: 'Recursos e Materiais Gratuitos | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Baixe guias, modelos e materiais técnicos sobre tributação, gestão contábil e obrigações fiscais preparados pela PERES PERES Consultoria & Contabilidade.',
    ogImage: ogImageDefault(),
  },
  '/politica-de-privacidade': {
    title: 'Política de Privacidade | PERES PERES Consultoria & Contabilidade',
    description:
      'Política de Privacidade e proteção de dados pessoais (LGPD) da PERES PERES Consultoria & Contabilidade, com sede em Brasília/DF.',
    canonical: 'https://peresperes.com.br/politica-de-privacidade',
    ogTitle: 'Política de Privacidade | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Política de Privacidade e proteção de dados pessoais (LGPD) da PERES PERES Consultoria & Contabilidade, com sede em Brasília/DF.',
    dateModified: '2026-10-28',
    ogImage: ogImageDefault(),
  },
  '/contato': {
    title: 'Fale Conosco | PERES PERES Consultoria & Contabilidade',
    description:
      'Canais de atendimento da PERES PERES Consultoria & Contabilidade: WhatsApp, telefone, e-mail e formulário, com responsabilidade técnica de Rafael Peres Peres Nunes Altoé, CRC 027704.',
    canonical: 'https://peresperes.com.br/contato',
    ogTitle: 'Fale Conosco',
    ogDescription:
      'Canais de atendimento da PERES PERES Consultoria & Contabilidade: WhatsApp, telefone, e-mail e formulário, com responsabilidade técnica de Rafael Peres Peres Nunes Altoé, CRC 027704.',
    ogImage: ogImageDefault(),
  },
  '/versao': {
    title: 'Versão publicada',
    description: 'Rota de verificação da versão publicada e da data do build do site.',
    canonical: 'https://peresperes.com.br/versao',
    ogTitle: 'Versão publicada',
    ogDescription: 'Rota de verificação da versão publicada e da data do build do site.',
    robots: 'noindex, nofollow',
    ogImage: ogImageDefault(),
  },
  '/obrigado': {
    title: 'Recebemos sua mensagem | PERES PERES Consultoria & Contabilidade',
    description:
      'Recebemos a sua mensagem enviada pelo formulário de contato da PERES PERES Consultoria & Contabilidade. Nossa equipe responde em até 15 dias.',
    canonical: 'https://peresperes.com.br/obrigado',
    ogTitle: 'Recebemos sua mensagem',
    ogDescription:
      'Recebemos a sua mensagem enviada pelo formulário de contato da PERES PERES Consultoria & Contabilidade. Nossa equipe responde em até 15 dias.',
    robots: 'noindex, nofollow',
    ogImage: ogImageDefault(),
  },
  '/trabalhe-conosco': {
    title: 'Trabalhe Conosco | PERES PERES Consultoria & Contabilidade',
    description:
      'Vagas abertas na PERES PERES Consultoria & Contabilidade, com modalidade, contrato e etapa do processo seletivo descritos em cada oportunidade.',
    canonical: 'https://peresperes.com.br/trabalhe-conosco',
    ogTitle: 'Trabalhe Conosco | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Vagas abertas na PERES PERES Consultoria & Contabilidade, com modalidade, contrato e etapa do processo seletivo descritos em cada oportunidade.',
    ogImage: ogImageDefault(),
  },
  '/entrar': {
    title: 'Entrar | PERES PERES Consultoria & Contabilidade',
    description:
      'Área de acesso restrito da PERES PERES Consultoria & Contabilidade, destinada ao login do responsável pelo painel administrativo do site.',
    canonical: 'https://peresperes.com.br/entrar',
    ogTitle: 'Entrar | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Área de acesso restrito da PERES PERES Consultoria & Contabilidade, destinada ao login do responsável pelo painel administrativo do site.',
    ogImage: ogImageDefault(),
  },
  '/servicos/certificado-digital': {
    title: 'Certificado Digital | PERES PERES Consultoria & Contabilidade',
    description:
      'Emissão e renovação de certificado digital e-CNPJ e e-CPF com apoio da PERES PERES Consultoria & Contabilidade, sem burocracia para a sua empresa.',
    canonical: 'https://peresperes.com.br/servicos/certificado-digital',
    ogTitle: 'Certificado Digital | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Emissão e renovação de certificado digital e-CNPJ e e-CPF com apoio da PERES PERES Consultoria & Contabilidade, sem burocracia para a sua empresa.',
    ogImage: ogImageDefault(),
  },
  '/servicos/registro-de-marcas': {
    title: 'Registro de Marcas | PERES PERES Consultoria & Contabilidade',
    description:
      'Registro de marcas junto ao INPI conduzido pela PERES PERES Consultoria & Contabilidade, da pesquisa de viabilidade até a concessão da marca.',
    canonical: 'https://peresperes.com.br/servicos/registro-de-marcas',
    ogTitle: 'Registro de Marcas | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Registro de marcas junto ao INPI conduzido pela PERES PERES Consultoria & Contabilidade, da pesquisa de viabilidade até a concessão da marca.',
    ogImage: ogImageDefault(),
  },
  '/servicos/inteligencia-financeira': {
    title: 'Inteligência Financeira | PERES PERES Consultoria & Contabilidade',
    description:
      'Inteligência financeira aplicada à gestão da empresa, com indicadores, fluxo de caixa e leitura de números organizados pela equipe contábil.',
    canonical: 'https://peresperes.com.br/servicos/inteligencia-financeira',
    ogTitle: 'Inteligência Financeira | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Inteligência financeira aplicada à gestão da empresa, com indicadores, fluxo de caixa e leitura de números organizados pela equipe contábil.',
    ogImage: ogImageDefault(),
  },
  '/perdao-divida-mei': {
    title: 'Perdão das dívidas do MEI | PERES PERES Consultoria & Contabilidade',
    description:
      'Entenda o perdão das dívidas da contribuição previdenciária do MEI previsto na Lei Complementar 238 de 2026: o que é perdoado, o que não é, a condição dos seis meses e a contrapartida ainda em aberto. PERES PERES Consultoria & Contabilidade.',
    canonical: 'https://peresperes.com.br/perdao-divida-mei',
    ogTitle: 'Perdão das dívidas do MEI | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Lei Complementar 238 de 2026 perdoa dívidas da contribuição previdenciária do MEI: o que é alcançado, a condição dos seis meses e os próximos passos.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras': {
    title:
      'Calculadoras Tributárias e Trabalhistas Gratuitas | PERES PERES Consultoria & Contabilidade',
    description:
      'Calculadoras tributárias e trabalhistas com alíquotas oficiais de 2026: Fator R, Custo de Funcionário CLT, PJ vs CLT, IRPF, Simples Nacional vs Lucro Presumido e mais.',
    canonical: 'https://peresperes.com.br/calculadoras',
    ogTitle:
      'Calculadoras Tributárias e Trabalhistas Gratuitas | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Calculadoras tributárias e trabalhistas com alíquotas oficiais de 2026: Fator R, Custo de Funcionário CLT, PJ vs CLT, IRPF, Simples Nacional e mais.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/fator-r': {
    title: 'Calculadora de Fator R | PERES PERES Consultoria & Contabilidade',
    description:
      'Estimativa do Fator R a partir da folha de salários e do faturamento dos últimos doze meses, para definir a alíquota do Simples Nacional da empresa.',
    canonical: 'https://peresperes.com.br/calculadoras/fator-r',
    ogTitle: 'Calculadora de Fator R | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Estimativa do Fator R a partir da folha de salários e do faturamento dos últimos doze meses, para definir a alíquota do Simples Nacional da empresa.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/simples-nacional-ou-lucro-presumido': {
    title:
      'Calculadora Simples Nacional ou Lucro Presumido | PERES PERES Consultoria & Contabilidade',
    description:
      'Comparativo de imposto devido no Simples Nacional e no Lucro Presumido a partir do faturamento, da folha e das despesas informadas pela empresa.',
    canonical: 'https://peresperes.com.br/calculadoras/simples-nacional-ou-lucro-presumido',
    ogTitle:
      'Calculadora Simples Nacional ou Lucro Presumido | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Comparativo de imposto devido no Simples Nacional e no Lucro Presumido a partir do faturamento, da folha e das despesas informadas pela empresa.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/custo-de-funcionario-clt': {
    title: 'Calculadora de Custo de Funcionário CLT | PERES PERES Consultoria & Contabilidade',
    description:
      'Cálculo do custo mensal de um funcionário CLT com salário, encargos, INSS, FGTS, férias, 13º e provisões, a partir do valor do salário bruto informado.',
    canonical: 'https://peresperes.com.br/calculadoras/custo-de-funcionario-clt',
    ogTitle: 'Calculadora de Custo de Funcionário CLT | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Cálculo do custo mensal de um funcionário CLT com salário, encargos, INSS, FGTS, férias, 13º e provisões, a partir do valor do salário bruto informado.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/pj-ou-clt': {
    title: 'Calculadora PJ ou CLT | PERES PERES Consultoria & Contabilidade',
    description:
      'Comparativo entre atuar como pessoa jurídica e como empregado CLT, com estimativa de impostos, encargos e valor líquido recebido em cada regime.',
    canonical: 'https://peresperes.com.br/calculadoras/pj-ou-clt',
    ogTitle: 'Calculadora PJ ou CLT | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Comparativo entre atuar como pessoa jurídica e como empregado CLT, com estimativa de impostos, encargos e valor líquido recebido em cada regime.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/simples-nacional-hibrido': {
    title: 'Calculadora Simples Nacional Híbrido | PERES PERES Consultoria & Contabilidade',
    description:
      'Simulação da composição híbrida de receitas no Simples Nacional, separando atividades por anexo e mostrando a alíquota efetiva de cada faixa.',
    canonical: 'https://peresperes.com.br/calculadoras/simples-nacional-hibrido',
    ogTitle: 'Calculadora Simples Nacional Híbrido | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Simulação da composição híbrida de receitas no Simples Nacional, separando atividades por anexo e mostrando a alíquota efetiva de cada faixa.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/juros-de-mora-de-tributos': {
    title: 'Calculadora de Juros de Mora de Tributos | PERES PERES Consultoria & Contabilidade',
    description:
      'Cálculo de juros pela Selic acumulada e multa de mora sobre tributos federais em atraso, com memória de cálculo mês a mês do período devedor.',
    canonical: 'https://peresperes.com.br/calculadoras/juros-de-mora-de-tributos',
    ogTitle: 'Calculadora de Juros de Mora de Tributos | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Cálculo de juros pela Selic acumulada e multa de mora sobre tributos federais em atraso, com memória de cálculo mês a mês do período devedor.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/irpf-e-restituicao': {
    title: 'Calculadora IRPF e Restituição | PERES PERES Consultoria & Contabilidade',
    description:
      'Calcule seu IRPF anual e restituição em tempo real. Deduções legais, alíquota efetiva e memória aberta pela tabela progressiva da Receita Federal.',
    canonical: 'https://peresperes.com.br/calculadoras/irpf-e-restituicao',
    ogTitle: 'Calculadora IRPF e Restituição | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Cálculo do IRPF anual com deduções legais, alíquota efetiva e memória aberta pela tabela progressiva da Receita Federal, com estimativa de restituição.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/juros-de-financiamento': {
    title: 'Calculadora de Juros de Financiamento | PERES PERES Consultoria & Contabilidade',
    description:
      'Comparativo entre os sistemas Price e SAC em financiamento imobiliário, com projeção de parcelas, juros acumulados e evolução do saldo devedor.',
    canonical: 'https://peresperes.com.br/calculadoras/juros-de-financiamento',
    ogTitle: 'Calculadora de Juros de Financiamento | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Comparativo entre os sistemas Price e SAC em financiamento imobiliário, com projeção de parcelas, juros acumulados e evolução do saldo devedor.',
    ogImage: ogImageDefault(),
  },
  '/calculadoras/pro-labore-ou-dividendos': {
    title: 'Calculadora Pró-labore ou Dividendos | PERES PERES Consultoria & Contabilidade',
    description:
      'Avaliação de INSS e imposto de renda sobre pró-labore e sobre a distribuição de lucros, considerando a retenção que incide acima de 50 mil reais.',
    canonical: 'https://peresperes.com.br/calculadoras/pro-labore-ou-dividendos',
    ogTitle: 'Calculadora Pró-labore ou Dividendos | PERES PERES Consultoria & Contabilidade',
    ogDescription:
      'Avaliação de INSS e imposto de renda sobre pró-labore e sobre a distribuição de lucros, considerando a retenção que incide acima de 50 mil reais.',
    ogImage: ogImageDefault(),
  },
  '/app': {
    title: 'Aplicativo PERES PERES: guias, documentos e atendimento no celular',
    description:
      'Aplicativo oficial da PERES PERES Consultoria & Contabilidade: guias e pagamentos, envio de documentos, arquivo permanente, atendimento e mais, direto do celular. Uso opcional; canais tradicionais seguem ativos.',
    canonical: 'https://peresperes.com.br/app',
    ogTitle: 'Aplicativo PERES PERES: guias, documentos e atendimento no celular',
    ogDescription:
      'Guias, documentos e atendimento do escritório em um só lugar, com uso opcional e todos os canais tradicionais ativos.',
    dateModified: '2026-12-05',
    ogImage: {
      file: '/share/app.jpg',
      width: 1536,
      height: 864,
      alt: 'Arte de compartilhamento da página Aplicativo PERES PERES: guias, documentos e atendimento no celular',
      type: 'image/jpeg',
    },
  },
  '/holdings-familiares-e-patrimoniais': {
    title: 'Estruturação de Holdings Familiares e Planejamento Patrimonial',
    description:
      'Estruturação de holdings familiares com desenho societário, sucessão e impacto fiscal avaliados juntos, para planejar família e patrimônio sem improviso.',
    canonical: 'https://peresperes.com.br/holdings-familiares-e-patrimoniais',
    ogTitle: 'Estruturação de Holdings Familiares e Planejamento Patrimonial',
    ogDescription:
      'Estruturação de holdings familiares com desenho societário, sucessão e impacto fiscal avaliados juntos, para planejar família e patrimônio sem improviso.',
    ogImage: {
      file: '/share/holdings-familiares.jpg',
      width: 1536,
      height: 864,
      alt: 'Arte de compartilhamento da página Holdings Familiares: estruturação e planejamento patrimonial da PERES PERES',
      type: 'image/jpeg',
    },
  },
}

/** JSON-LDs extras que cada página registra via useEffect (id do script). */
const JSONLD_IDS_BY_ROUTE: Record<string, string[]> = {
  '/profissoes-regulamentadas/advogados': ['faq-jsonld-advogados'],
  '/profissoes-regulamentadas/medicos': ['faq-jsonld-medicos'],
  '/profissoes-regulamentadas/psicologos': ['faq-jsonld-psicologos'],
  '/profissoes-regulamentadas/engenheiros': ['faq-jsonld-engenheiros'],
  '/profissoes-regulamentadas/arquitetos': ['faq-jsonld-arquitetos'],
  '/contabilidade-para-agencias-de-publicidade': ['faq-jsonld-publicidade-comunicacao'],
  '/contabilidade-para-educacao-e-treinamentos': ['faq-jsonld-educacao-treinamentos'],
  '/contabilidade-para-ecommerce': ['faq-jsonld-ecommerce'],
  '/contabilidade-para-startups-e-tech': ['faq-jsonld-startups-tech'],
  '/contabilidade-para-clinicas-medicas': ['faq-jsonld-clinicas-medicas'],
  '/contabilidade-para-agencias-de-viagem': ['faq-jsonld-agencias-viagem'],
  '/holdings-familiares-e-patrimoniais': ['faq-jsonld-holdings-familiares'],
  '/reforma-tributaria': ['faq-jsonld-reforma-tributaria'],
  '/app': ['app-page-jsonld'],
}

/**
 * Renderiza uma rota em string HTML (SSR) e devolve corpo + SEO da rota.
 * Executado dentro do Vite via ssrLoadModule, uma vez por rota.
 */
/**
 * Pré-resolve a vigência dos índices (coleção "indices") UMA VEZ por build,
 * antes de qualquer renderização, para a data chegar pronta na página. Em
 * falha de leitura o mapa fica vazio e os itens de vigência simplesmente não
 * aparecem (sem "[a confirmar]", sem data inventada). Chamado pelo
 * scripts/prerender.mjs antes do laço de rotas.
 */
export async function prepareVigencia(): Promise<void> {
  const map = await prefetchVigenciaMap()
  setVigenciaMap(map)
  const resolvidas = Object.values(map).filter(Boolean).length
  if (resolvidas > 0) {
    console.log(`prerender: vigência dos índices pré-resolvida (${resolvidas} calculadora(s))`)
  } else {
    console.warn('prerender: vigência dos índices indisponível; itens serão omitidos')
  }
}

/** Script inline (mapa de vigências) a injetar no head do HTML gerado. */
export function vigenciaScriptTag(): string {
  return buildVigenciaScript()
}

export function renderRoute(path: string): PrerenderedPage {
  const seo = SEO_BY_ROUTE[path]
  if (!seo) {
    throw new Error(`prerender: rota sem SEO mapeado: ${path}`)
  }

  // Endurecimento: toda rota pré-renderizada precisa de título, descrição,
  // canonical e etiquetas de compartilhamento PRÓPRIOS. Faltar qualquer um
  // falha o build com a rota e o campo exatos, em vez de gerar HTML com
  // texto institucional genérico.
  const missingFields: string[] = []
  if (!seo.title) missingFields.push('title (título da aba)')
  if (!seo.description) missingFields.push('description (meta description)')
  if (!seo.canonical) missingFields.push('canonical (endereço canônico)')
  if (!seo.ogTitle) missingFields.push('ogTitle (título de compartilhamento)')
  if (!seo.ogDescription) missingFields.push('ogDescription (descrição de compartilhamento)')
  if (!seo.ogImage) missingFields.push('ogImage (imagem de compartilhamento)')
  if (missingFields.length > 0) {
    throw new Error(
      `prerender: rota ${path} sem etiqueta própria em SEO_BY_ROUTE: ${missingFields.join('; ')}`,
    )
  }

  let html = ''
  try {
    html = renderToString(
      <Suspense fallback={null}>
        <StaticRouter location={path}>
          <AppRoutes />
        </StaticRouter>
      </Suspense>,
    )
  } catch (err) {
    // Sem corpo, o prerender falha: um HTML só de head seria pior que o atual.
    throw new Error(`prerender: falha ao renderizar ${path}: ${(err as Error)?.message}`)
  }

  if (!html || html.replace(/<[^>]*>/g, '').trim().length < 200) {
    throw new Error(
      `prerender: HTML de ${path} veio sem conteúdo textual real (verifique se o App montou a rota)`,
    )
  }

  return {
    html,
    seo,
    share: {
      ogTitle: seo.ogTitle,
      ogDescription: seo.ogDescription,
      ogUrl: seo.canonical,
      ogImage: seo.ogImage,
    },
    jsonLdIds: JSONLD_IDS_BY_ROUTE[path] || [],
  }
}
