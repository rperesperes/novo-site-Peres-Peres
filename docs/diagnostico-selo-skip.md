# Diagnóstico: texto "Criado com o Skip" no rodapé das páginas publicadas

Rodada de investigação (2026-12-06), a pedido do usuário, após o texto "Criado com o Skip"
aparecer no fim do rodapé das páginas publicadas (inclusive a inicial, rota "/"), mesmo
com a remoção de selo ativada nas configurações do projeto.

**Conclusão em uma linha:** o texto é injetado em tempo de execução pelo script
protegido da plataforma (`goskip.dev/skip.js`, marcado `@skip-protected` no index.html);
não existe em nenhum código editável do projeto, e nada foi removido nesta rodada.
A correção (honrar a configuração "remoção de selo") depende do suporte da Skip.

## 1. Inventário do index.html (todos os scripts e etiquetas)

| #   | Elemento                                        | Trecho exato                                                                                                               | Pode inserir texto no rodapé?                                                 |
| --- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | JSON-LD estruturado (linhas 14-51)              | `<script type="application/ld+json">` com schema.org da organização (AccountingService/LegalService)                       | Não. Dados estruturados, invisíveis ao visitante                              |
| 2   | Guarda de CSSStyleSheet (linhas 90-121)         | `<script>` inline com `Object.defineProperty(proto, "cssRules", ...)` em try/catch                                         | Não. Só evita SecurityError com stylesheets cross-origin; não cria nós no DOM |
| 3   | Script protegido da plataforma (linhas 122-123) | `<!-- @skip-protected: Do not remove. Required for app features. -->` `<script src="https://goskip.dev/skip.js"></script>` | **Sim. É a origem do texto** (ver seção 3)                                    |
| 4   | Entry point do app (linhas 124-125)             | `<!-- @skip-protected: Do not remove. App entrypoint. -->` `<script type="module" src="/src/main.tsx"></script>`           | Não. É o próprio bundle React (Footer incluído), que não contém o selo        |

A etiqueta `<meta name="author" content="Skip...">` já foi removida em rodada anterior
e não existe mais; não restou nenhuma outra etiqueta com "Skip" no head.

## 2. Verificação do prerender e do Footer

- `scripts/prerender.mjs`: substitui apenas title, meta description, canonical,
  og:_/twitter:_, o conteúdo de `<div id="root">` e os JSON-LDs da rota. Não conhece
  "Skip" nem injeta qualquer texto de rodapé.
- `src/ssr/prerender-entry.tsx`: tabela de SEO por rota + renderização SSR. Nenhuma
  ocorrência de selo, marcador ou espaço reservado.
- `src/components/Footer.tsx`: lido por inteiro (268 linhas). Não contém "Skip",
  "Criado", "selo" nem elemento reservado. O rodapé termina em Copyright + link de
  Política de Privacidade.
- Grep em todo o código: "Criado com o Skip" só existe neste documento e em README.md
  (documentação). O arquivo `public/skip.png` (imagem do selo) existe em `public/`,
  colocado pela plataforma, mas nenhum código do projeto o referencia.

## 3. Evidência da origem (produção e script remoto)

- HTML servido em produção (`https://peresperes.com.br/`, lido ao vivo): o corpo
  renderizado termina com `![Skip](https://peresperes.com.br/skip.png)Criado com o Skip`,
  um nó que não existe em nenhuma fonte do projeto. O restante da página não menciona
  "Skip" em nenhum conteúdo institucional.
- Conteúdo do script `https://goskip.dev/skip.js` (lido por completo): bundle minificado
  que roda no `window.load`, observa o DOM com `MutationObserver` e injeta elementos no
  corpo da página (overlays de preview e o selo). É o único elemento em runtime capaz de
  inserir conteúdo fora do bundle React, e o único marcado como protegido
  ("Required for app features").

## 4. O que foi feito

**Nada foi removido nem alterado no site.** Conforme a instrução do usuário, quando a
origem é script protegido da plataforma, não se deve tentar alterá-lo, apenas documentar.
Nenhuma página, rodapé ou conteúdo foi modificado; este documento é o único arquivo novo,
e existe apenas para registrar a conclusão.

- Ação de remoção: **não aplicável** (origem externa e protegida).
- Pendência com o suporte da Skip: a configuração "remoção de selo" do projeto não está
  sendo honrada pelo script `goskip.dev/skip.js` nas páginas publicadas.
- Remover `public/skip.png` do projeto não resolveria: o script referencia a imagem
  independentemente, e o arquivo foi mantido intocado.
