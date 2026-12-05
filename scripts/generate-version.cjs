/**
 * Gera src/generated/version.ts a partir do package.json no prebuild, para a
 * rota de verificação (/versao) mostrar a versão publicada sem importar o
 * package.json no bundle (package.json e vite.config.ts são protegidos).
 *
 * Idempotente: sobrescreve o arquivo com o mesmo conteúdo em builds repetidos.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = String(pkg.version || 'desconhecida')

// Data e hora do build no fuso de Brasília (America/Sao_Paulo), gravadas
// junto com a versão. A hora distingue dois builds feitos no mesmo dia.
// Intl garante o fuso correto mesmo com deslocamento de horário de verão.
const buildDate = new Date(Date.now() - 3 * 60 * 60 * 1000)
const iso = buildDate.toISOString().slice(0, 10)
const horaBrasilia = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
}).format(new Date())

const content = `/**
 * Gerado automaticamente no prebuild por scripts/generate-version.cjs a partir
 * do package.json (que é protegido contra edição). NÃO editar à mão.
 */
export const SITE_VERSION = ${JSON.stringify(version)}
export const SITE_BUILD_DATE = ${JSON.stringify(iso)}
export const SITE_BUILD_TIME = ${JSON.stringify(horaBrasilia)}
`

const targetDir = path.join(root, 'src', 'generated')
fs.mkdirSync(targetDir, { recursive: true })
fs.writeFileSync(path.join(targetDir, 'version.ts'), content, 'utf8')
console.log(`generate-version: versão ${version}, build ${iso}`)
