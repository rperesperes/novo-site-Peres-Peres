#!/usr/bin/env node
/* eslint-disable no-console */
// Ajuste tipográfico das calculadoras (regras 1-5). Altera SOMENTE classes
// utilitárias; nenhum texto, fórmula, resultado ou título é modificado.
// Uso: node scripts/fix-calculator-typography.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const pagesDir = resolve(__dirname, '..', 'src', 'pages')

// Revisadas na rodada anterior (commit 9e541a6), a título de referência:
// CustoDeFuncionarioCLTCalculator.tsx, FatorRCalculator.tsx.
const FILES = [
  'SimplesNacionalHibridoCalculator.tsx',
  'SimplesNacionalOuLucroPresumidoCalculator.tsx',
  'JurosDeFinanciamentoCalculator.tsx',
  'JurosDeMoraDeTributosCalculator.tsx',
  'IRPFeRestituicaoCalculator.tsx',
  'PJouCLTCalculator.tsx',
  'ProLaboreDividendosCalculator.tsx',
  'CalculatorsHub.tsx',
  'CalculatorDetail.tsx',
]

// Regra 1: prosa nunca em mono (rótulos, notas, breadcrumb e parágrafos).
// Rótulos caixa-alta passam de font-mono para font-sans.
// Fórmulas (Memória de Cálculo) e valores numéricos permanecem em mono.
const PROSE_MONO = [
  ['text-xs font-mono uppercase', 'text-xs font-sans uppercase'],
  ['font-mono text-xs uppercase', 'font-sans text-xs uppercase'],
  ['font-mono text-xs font-bold uppercase', 'font-sans text-xs font-bold uppercase'],
  ['text-xs font-mono text-neutral-500 uppercase', 'text-xs font-sans text-neutral-500 uppercase'],
  ['font-mono text-xs text-neutral-500 uppercase', 'font-sans text-xs text-neutral-500 uppercase'],
  [
    'text-[11px] font-mono text-neutral-500 uppercase',
    'text-sm font-sans text-neutral-500 uppercase',
  ],
  ['text-[11px] font-mono uppercase', 'text-sm font-sans uppercase'],
]

// Regra 4: rótulos caixa-alta em 14px e cor escurecida.
const UPPERCASE_SANS = [
  [
    'className="text-xs font-sans uppercase tracking-wider text-neutral-500',
    'className="text-sm font-sans uppercase tracking-wider text-neutral-700',
  ],
  [
    'className="text-xs font-sans uppercase text-neutral-500 block',
    'className="text-sm font-sans uppercase text-neutral-700 block',
  ],
  [
    'className="text-xs font-sans text-neutral-500 uppercase tracking-wider"',
    'className="text-sm font-sans text-neutral-700 uppercase tracking-wider"',
  ],
  [
    'className="text-xs font-sans uppercase tracking-wider text-neutral-500 block',
    'className="text-sm font-sans uppercase tracking-wider text-neutral-700 block',
  ],
]

// Regra 2/3: corpos de 11px sobem para >= 14px; cinzas claros escurecem.
const SIZES = [
  ['text-[11px] ', 'text-sm '],
  ['text-[10px] ', 'text-xs '],
]

const COLORS = [
  ['text-neutral-500 uppercase', 'text-neutral-700 uppercase'],
  ['text-neutral-500 uppercase tracking-wider', 'text-neutral-700 uppercase tracking-wider'],
  ['uppercase tracking-wider text-neutral-500', 'uppercase tracking-wider text-neutral-700'],
  ['text-neutral-500 block mb-1">', 'text-neutral-700 block mb-1">'],
  ['text-neutral-500 block mb-2">', 'text-neutral-700 block mb-2">'],
  ['text-neutral-500 block mb-0.5"', 'text-neutral-700 block mb-0.5"'],
]

const RELAX = [
  ['text-xs text-neutral-500 mb-2">', 'text-sm text-neutral-700 leading-relaxed mb-2">'],
  ['text-xs text-neutral-600 mb-4">', 'text-sm text-neutral-700 leading-relaxed mb-4">'],
  ['text-xs text-neutral-600 mt-2">', 'text-sm text-neutral-700 leading-relaxed mt-2">'],
  ['text-xs text-neutral-600 leading-relaxed">', 'text-sm text-neutral-700 leading-relaxed">'],
  [
    'text-xs text-neutral-600 mb-6 leading-relaxed">',
    'text-sm text-neutral-700 leading-relaxed mb-6">',
  ],
  [
    'text-xs text-neutral-600 mb-4 leading-relaxed">',
    'text-sm text-neutral-700 leading-relaxed mb-4">',
  ],
  // Meta "• Valor" à direita na resposta principal (regra 3: mínimo cinza-700).
  [
    '<span className="text-xs font-normal text-neutral-500"> /mês</span>',
    '<span className="text-xs font-normal text-neutral-700"> /mês</span>',
  ],
  // Nota de rodapé dos cards de cenário (regras 2 e 3).
  [
    '<p className="text-xs text-neutral-600 mb-4 leading-relaxed">',
    '<p className="text-sm text-neutral-700 leading-relaxed mb-4">',
  ],
  // Cartões "1./2./3." com base legal em texto corrido: mínimo 14px (regra 2).
  [
    'className="grid sm:grid-cols-3 gap-3 text-xs">',
    'className="grid sm:grid-cols-3 gap-3 text-sm">',
  ],
]

const HUB = [
  // Rótulo "Metodologia e Rigor Técnico" (regra 4): sans, 14px, escurecido.
  [
    'className="text-xs font-mono uppercase tracking-wider text-neutral-500 block mb-2"',
    'className="text-sm font-sans uppercase tracking-wider text-neutral-700 block mb-2"',
  ],
  // Meta do card: era mono em prosa (regra 1) e cinza claro (regra 3).
  [
    'className="flex items-center justify-between text-xs text-neutral-500 mb-2 font-mono"',
    'className="flex items-center justify-between text-xs text-neutral-700 mb-2 font-sans"',
  ],
  // "Atualizado em" e base legal do card (regras 2 e 3).
  ['className="text-[11px] bg-neutral-100 px-2', 'className="text-xs bg-neutral-100 px-2'],
  [
    'className="text-[11px] text-neutral-500 truncate max-w-[170px]"',
    'className="text-xs text-neutral-700 truncate max-w-[170px]"',
  ],
]

for (const file of FILES) {
  const rules =
    file === 'CalculatorsHub.tsx'
      ? [...PROSE_MONO, ...UPPERCASE_SANS, ...SIZES, ...COLORS, ...RELAX, ...HUB]
      : [...PROSE_MONO, ...UPPERCASE_SANS, ...SIZES, ...COLORS, ...RELAX]
  const path = resolve(pagesDir, file)
  let src = readFileSync(path, 'utf8')
  const before = src
  for (const [from, to] of [...PROSE_MONO, ...UPPERCASE_SANS, ...SIZES, ...COLORS, ...RELAX]) {
    src = src.split(from).join(to)
  }
  if (src !== before) {
    writeFileSync(path, src)
    console.log(`atualizado: ${file}`)
  } else {
    console.log(`sem mudanças: ${file}`)
  }
}
