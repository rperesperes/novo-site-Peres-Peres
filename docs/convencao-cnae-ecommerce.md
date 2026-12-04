# Convenção interna, tabela de ramos e canais de venda (página de E-commerce)

Arquivo de referência para `src/components/EcommerceCnaeSection.tsx`, seção
"CNAE, regime tributário e ICMS" da rota `/contabilidade-para-ecommerce`.

## Regra interna de validação

Nenhum código de subclasse da tabela pode ser criado ou alterado sem validação
expressa do escritório, PERES PERES Consultoria & Contabilidade.

A tabela atual foi preenchida a partir de levantamento em fontes públicas e
está PENDENTE de conferência técnica final. Enquanto essa conferência não
acontecer, as linhas sem número preenchido continuam sem número (texto
"Código do produto vendido") e nenhuma linha nova entra sem aprovação.

## Restrições de renderização

O aviso acima é registro de código e de documentação interna, e NÃO pode
aparecer na página renderizada:

- Em JSX, o aviso fica em comentário de bloco `/** ... */` no topo do arquivo
  TSX, fora do `return`, que o bundler remove e o servidor de pré-renderização
  não imprime no HTML.
- Comentário de linha JSX (`{/* ... */}`) dentro do corpo renderizado não é
  aceito para esse registro, porque chega ao navegador como comentário HTML
  visível no código-fonte da página.
- A fonte única da verdade interna é este arquivo em `docs/`; o comentário no
  TSX aponta para ele.

## Estado atual

- Estrutura fixa: 18 linhas (13 ramos de produto, 4 canais de venda e a linha
  de fechamento "Outros ramos").
- Códigos de subclasse congelados: 4781-4/00, 4782-2/02, 4782-2/01, 4772-5/00,
  4729-6/99, 4771-7/01, 4753-9/00, 4754-7/01, 4751-2/01, 4752-1/00, 4723-7/00,
  4744-0/01, 4744-0/99, 4530-7/03, 4530-7/05, 4761-0/01, 4761-0/02, 4761-0/03,
  4763-6/02, 4763-6/01, 4783-1/01, 7490-1/04 e 4789-0/99.
- Pendência: conferência técnica final dos códigos pelo escritório.
