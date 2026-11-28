# Imagens de compartilhamento (og:image)

Esta pasta guarda as imagens de compartilhamento social (og:image) do site.

Regra vigente: enquanto uma rota não tiver arte própria disponível, ela mantém o
logo padrão (`/share/logo-peresperes.png`, 700x550, PNG). A arte própria
(holdings-familiares.jpg, servicos.jpg e reforma-tributaria.jpg) é GERADA no
prebuild por scripts/share-art-jpeg.cjs a partir dos PNGs originais de
src/assets/ (cópia fiel, sem recorte, sem reamostragem, sem barras) e declarada
na tabela SEO_BY_ROUTE de src/ssr/prerender-entry.tsx, no campo ogImage da rota.
Os PNGs originais permanecem em src/assets/ como fonte única e intocados.

Formato do registro por rota:

```ts
ogImage: {
  file: '/share/nome-do-arquivo.jpg',
  width: 1536,
  height: 864,
  alt: 'Descrição da imagem em português',
  type: 'image/jpeg',
}
```

O prebuild busca qualidade 92 abaixo de 250 KB por arte (reduz de 5 em 5 se
preciso) e o validador do prerender exige: arquivo existente em public/share/,
largura, altura, alt e tipo preenchidos; arte própria com largura mínima de
1200px e tamanho de até 300 KB (o logo padrão fica fora dessas regras). Qualquer
falha nomeia a rota e o arquivo e aborta o build.
