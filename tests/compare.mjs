// Compares our output with the official compiler, through WebAssembly and the command line.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { compile } from 'tailwindcss'

const source = '<div class="flex p-4 hover:flex unknown-class hover:p-1 block"></div>'
const classes = ['flex', 'p-4', 'hover:flex', 'hover:p-1', 'block', 'unknown-class']

const wasm = await WebAssembly.compile(readFileSync(new URL('../build/hemowind.wasm', import.meta.url)))
const imports = WebAssembly.Module.imports(wasm)
if (imports.length) throw new Error(`module imports ${JSON.stringify(imports)}`)
const e = (await WebAssembly.instantiate(wasm, {})).exports
e.__wasm_call_ctors?.()

function ours(text) {
  const input = new TextEncoder().encode(text)
  const inPtr = e.blood_alloc(input.length, 16) >>> 0
  new Uint8Array(e.memory.buffer, inPtr, input.length).set(input)
  const size = Number(e.hemowind_compile(inPtr, input.length, 0, 0))
  const outPtr = e.blood_alloc(size, 16) >>> 0
  const written = Number(e.hemowind_compile(inPtr, input.length, outPtr, size))
  const css = new TextDecoder().decode(new Uint8Array(e.memory.buffer, outPtr, written).slice())
  e.blood_free(inPtr, input.length)
  e.blood_free(outPtr, size)
  return css
}

// The prototype does not read themes yet, so compare everything after the theme variables.
const theme = '@theme { --spacing: 0.25rem; } @tailwind utilities;'
const official = (await compile(theme)).build(classes)
const want = official.slice(official.indexOf('}\n') + 2)
const viaWasm = ours(source)
const viaCli = execFileSync(new URL('../build/hemowind', import.meta.url).pathname, { input: source, encoding: 'utf8' })
if (viaWasm !== viaCli) throw new Error('WebAssembly and command line outputs differ')
if (viaWasm !== want) { console.log(want, '-----\n', viaWasm); throw new Error('output differs from Tailwind CSS') }
console.log('identical output: wasm, command line, and Tailwind CSS; wasm imports: 0')
