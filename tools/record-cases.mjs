// Records test cases from Tailwind CSS's own test suite (MIT licensed).
//
//   git clone --depth 1 -b v4.3.5 https://github.com/tailwindlabs/tailwindcss /tmp/tailwind
//   node tools/record-cases.mjs /tmp/tailwind
//
// It copies the official compiler, logs every call its tests make, then replays each call with
// the published npm package. Only calls that give the same answer both times are kept.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compile } from 'tailwindcss'
import { copyOfficial, runTests } from './official.mjs'

const { work, version } = copyOfficial(process.argv[2])
const log = join(work, 'calls.jsonl')
const entry = join(work, 'packages/tailwindcss/src/index.ts')
const marker = 'export async function compile('
const original = readFileSync(entry, 'utf8')
if (original.split(marker).length !== 2) throw new Error('compile() not found in the official source')
writeFileSync(
  entry,
  original.replace(marker, 'async function compileOriginal(') +
    `
import { appendFileSync as __append } from 'node:fs'
export const compile: typeof compileOriginal = async (css, opts = {}) => {
  let { expect } = await import('vitest')
  let state = expect.getState()
  let call: any = {
    file: state.testPath?.split('/src/').pop(),
    test: state.currentTestName,
    css,
    polyfills: opts.polyfills ?? null,
    sheets: {},
    modules: false,
  }
  let log = (extra: any) => __append(${JSON.stringify(log)}, JSON.stringify({ ...call, ...extra }) + '\\n')
  let options: any = { ...opts }
  if (opts.loadStylesheet) {
    options.loadStylesheet = async (id: string, base: string) => {
      let sheet = await opts.loadStylesheet!(id, base)
      call.sheets[base + '\\0' + id] = sheet
      return sheet
    }
  }
  if (opts.loadModule) {
    options.loadModule = (...args: any) => {
      call.modules = true
      return (opts.loadModule as any)(...args)
    }
  }
  call.base = opts.base ?? ''
  let api
  try {
    api = await compileOriginal(css, options)
  } catch (error: any) {
    log({ candidates: [], error: error.message })
    throw error
  }
  let seen = new Set<string>()
  return {
    ...api,
    build(candidates) {
      for (let candidate of candidates) seen.add(candidate)
      let output = api.build(candidates)
      log({ candidates: [...seen], output })
      return output
    },
  }
}
`,
)
runTests(work)
if (!existsSync(log)) throw new Error('no calls were recorded')

// The published package starts its output with a license line; the source does not.
const withoutBanner = (css) => css.replace(/^\/\*! tailwindcss v[^\n]*\*\/\n/, '')
const counts = { recorded: 0, duplicate: 0, javascript: 0, unstable: 0, kept: 0 }
const seen = new Set()
const files = new Map()
for (const line of readFileSync(log, 'utf8').trim().split('\n')) {
  const call = JSON.parse(line)
  counts.recorded++
  const key = JSON.stringify([call.css, call.candidates, call.sheets, call.polyfills])
  if (seen.has(key)) { counts.duplicate++; continue }
  seen.add(key)
  // JavaScript plugins and config files are outside Hemowind's scope.
  if (call.modules || /@(plugin|config)\b/.test(call.css + JSON.stringify(call.sheets))) { counts.javascript++; continue }
  const options = { base: call.base, loadStylesheet: async (id, base) => call.sheets[base + '\0' + id] }
  if (call.polyfills !== null) options.polyfills = call.polyfills
  let output, error
  try { output = withoutBanner((await compile(call.css, options)).build(call.candidates)) } catch (e) { error = e.message }
  if (output !== call.output || error !== call.error) { counts.unstable++; continue }
  counts.kept++
  const entry = { test: call.test, css: call.css, candidates: call.candidates }
  if (Object.keys(call.sheets).length) entry.sheets = Object.entries(call.sheets).map(([k, s]) => ({ from: k.split('\0')[0], id: k.split('\0')[1], base: s.base, css: s.content }))
  if (call.polyfills !== null) entry.polyfills = call.polyfills
  if (error !== undefined) entry.error = error
  else entry.output = output
  const name = call.file.replace(/\.test\.ts$/, '').replaceAll('/', '-')
  if (!files.has(name)) files.set(name, [])
  files.get(name).push(entry)
}
const out = new URL('../tests/cases/', import.meta.url)
mkdirSync(out, { recursive: true })
for (const [name, cases] of files) writeFileSync(new URL(`${name}.jsonl`, out), cases.map((c) => JSON.stringify(c)).join('\n') + '\n')
writeFileSync(new URL('version.json', out), JSON.stringify({ tailwindcss: version, ...counts }, null, 2) + '\n')
console.log(counts)
