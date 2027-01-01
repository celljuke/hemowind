// Records what Tailwind CSS makes of its own default theme and reset styles.
//
//   npm install
//   node tools/record-theme.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { compile } from 'tailwindcss'

const files = { tailwindcss: 'index.css', 'tailwindcss/theme.css': 'theme.css', 'tailwindcss/preflight.css': 'preflight.css' }
const cases = {
  'every variable': ["@import 'tailwindcss/theme.css' theme(static);", []],
  'every variable, with a prefix': ["@import 'tailwindcss/theme.css' theme(static) prefix(tw);", []],
  'variables that are not used': ["@import 'tailwindcss/theme.css' layer(theme);", []],
  'inline variables': ["@import 'tailwindcss/theme.css' theme(inline);\na { color: --theme(--color-red-500 / 50%); margin: --spacing(3) }", []],
  'changed variables': ["@import 'tailwindcss/theme.css';\n@theme { --color-*: initial; --color-brand: #0af; --font-sans: Inter }\na { color: var(--color-brand); background: var(--color-red-500); font: 1rem var(--default-font-family) }", []],
  'reset styles': ["@import 'tailwindcss/theme.css' layer(theme);\n@import 'tailwindcss/preflight.css' layer(base);", []],
  'the whole package': ["@import 'tailwindcss';", ['flex', 'hover:block', '--color-red-500', '--animate-spin']],
  'the whole package, as a reference': ["@reference 'tailwindcss';\na { color: var(--color-red-500); width: --theme(--breakpoint-sm) }", ['flex']],
}

const lines = []
for (const [name, [css, candidates]] of Object.entries(cases)) {
  const sheets = []
  const loadStylesheet = async (id, from) => {
    const content = readFileSync(new URL(`../node_modules/tailwindcss/${files[id]}`, import.meta.url), 'utf8')
    sheets.push({ from, id, base: '/tailwindcss', css: content })
    return { path: id, base: '/tailwindcss', content }
  }
  const output = (await compile(css, { base: '/app', loadStylesheet })).build(candidates).replace(/^\/\*! tailwindcss v[^\n]*\*\/\n/, '')
  lines.push(JSON.stringify({ test: `default theme > ${name}`, css, candidates, sheets, output }))
}
writeFileSync(new URL('../tests/cases/default-theme.jsonl', import.meta.url), lines.join('\n') + '\n')
console.log(`${lines.length} cases`)
