// Runs every recorded case through the WebAssembly build and prints how many match exactly.
//
//   npm run score                    print the score
//   npm run score -- --show flex     print the first failing case whose name contains "flex"
//   npm run score -- --check         fail if a case that used to match no longer does
//   npm run score -- --update        save the cases that match now as the new baseline
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const wasm = new WebAssembly.Module(readFileSync(new URL('../build/hemowind.wasm', import.meta.url)))
const imports = WebAssembly.Module.imports(wasm)
if (imports.length) throw new Error(`the module must import nothing, but imports ${JSON.stringify(imports)}`)

let exports
function start() {
  exports = new WebAssembly.Instance(wasm, {}).exports
  exports.__wasm_call_ctors?.()
}
start()

function alloc(size) {
  if (size === 0) return 0
  const ptr = exports.blood_alloc(size, 16) >>> 0
  if (ptr === 0) throw new Error('out of memory')
  return ptr
}

function put(text) {
  const bytes = new TextEncoder().encode(text)
  const ptr = alloc(bytes.length)
  new Uint8Array(exports.memory.buffer, ptr, bytes.length).set(bytes)
  return [ptr, bytes.length]
}

// The first guess at the size of the answer. A bigger answer takes a second call.
let room = 1 << 16

function call(input) {
  const [ptr, length] = put(JSON.stringify(input))
  while (true) {
    const out = alloc(room)
    const size = Number(exports.hemowind_compile(ptr, length, out, room))
    const answer = size <= room && JSON.parse(new TextDecoder().decode(new Uint8Array(exports.memory.buffer, out, size)))
    exports.blood_free(out, room)
    if (answer) { exports.blood_free(ptr, length); return answer }
    room = size
  }
}

// Loads imports the way a host does: compile, load what is missing, compile again.
function compile(test) {
  const known = test.sheets ?? []
  const polyfills = test.polyfills ?? 3
  const input = {
    css: test.css, candidates: test.candidates, base: known[0]?.from ?? '', sheets: [],
    fallbacks: { properties: (polyfills & 1) !== 0, color_mix: (polyfills & 2) !== 0 },
  }
  while (true) {
    const answer = call(input)
    if (!answer.missing?.length) return answer
    for (const { id, from } of answer.missing) {
      const sheet = known.find((s) => s.id === id && s.from === from)
      if (!sheet) throw new Error(`the case has no stylesheet for ${id} from ${from}`)
      input.sheets.push(sheet)
    }
  }
}

const args = process.argv.slice(2)
const show = args.includes('--show') ? args[args.indexOf('--show') + 1] ?? '' : null
const casesDir = new URL('./cases/', import.meta.url)
const baselineFile = new URL('./passing.json', import.meta.url)
const passing = {}
const table = {}
const total = { css: 0, 'of css': 0, empty: 0, 'of empty': 0, error: 0, 'of error': 0 }
let shown = false

for (const file of readdirSync(casesDir).filter((f) => f.endsWith('.jsonl')).sort()) {
  const name = file.replace('.jsonl', '')
  const row = (table[name] = { css: 0, 'of css': 0, empty: 0, 'of empty': 0, error: 0, 'of error': 0 })
  passing[name] = []
  readFileSync(new URL(file, casesDir), 'utf8').trim().split('\n').forEach((line, index) => {
    const test = JSON.parse(line)
    const kind = 'error' in test ? 'error' : test.output === '' ? 'empty' : 'css'
    let got
    try { got = compile(test) } catch (error) { got = { crash: error.message }; start() }
    const ok = kind === 'error' ? got.error === test.error : got.css === test.output
    for (const counts of [row, total]) { counts[`of ${kind}`]++; if (ok) counts[kind]++ }
    if (ok) passing[name].push(index + 1)
    else if (show !== null && !shown && test.test?.includes(show)) {
      shown = true
      console.log(`${file}:${index + 1} ${test.test}\n\n--- css\n${test.css}\n--- classes\n${test.candidates.join('\n')}\n--- want\n${test.error ?? test.output}\n--- got\n${got.css ?? got.error ?? JSON.stringify(got)}\n`)
    }
  })
}

table.total = total
console.table(table)
const percent = (100 * total.css / total['of css']).toFixed(1)
console.log(`Score: ${total.css} of ${total['of css']} cases that expect CSS match exactly (${percent}%).`)
console.log('"empty" cases expect no CSS. They pass easily while few classes are known, so they are not in the score.')

if (args.includes('--update')) writeFileSync(baselineFile, JSON.stringify(passing) + '\n')
if (args.includes('--check')) {
  const before = JSON.parse(readFileSync(baselineFile, 'utf8'))
  const lost = Object.entries(before).flatMap(([name, lines]) => lines.filter((n) => !passing[name]?.includes(n)).map((n) => `${name}.jsonl:${n}`))
  if (lost.length) { console.error(`${lost.length} cases no longer match:\n${lost.slice(0, 20).join('\n')}`); process.exit(1) }
  console.log('No case was lost since the last baseline.')
}
