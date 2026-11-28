# Imagens de compartilhamento (og:image)

Esta pasta guarda as imagens de compartilhamento social (og:image) do site.

Regra vigente: enquanto uma rota não tiver arte própria disponível, ela mantém o
logo padrão (`/share/logo-peresperes.png`, 700x550, PNG). A arte própria é
adicionada aqui e registrada na tabela SEO_BY_ROUTE de
src/ssr/prerender-entry.tsx, no campo ogImage da rota.

Formato do registro por rota:

```ts
ogImage: {
  file: '/share/nome-do-arquivo.png',
  width: 1200,
  height: 630,
  alt: 'Descrição da imagem em português',
  type: 'image/png',
}
```

O prerender valida: arquivo existente em public/share/, largura, altura, alt e
tipo preenchidos. Qualquer falha nomeia a rota e o arquivo e aborta o build.
