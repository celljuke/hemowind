// Writes cli/tailwind_css.blood: the theme and the reset styles of Tailwind CSS.
// Run `npm install` first, then `node tools/record-css.mjs`.
import { readFileSync, writeFileSync } from 'node:fs'

const folder = new URL('../node_modules/tailwindcss/', import.meta.url)
const { version } = JSON.parse(readFileSync(new URL('package.json', folder), 'utf8'))
const quote = (text) => '"' + text.replace(/[\\"]/g, '\\$&').replaceAll('$', '$$$$').replace(/\n/g, '\\n') + '"'
const read = (name) => quote(readFileSync(new URL(name, folder), 'utf8'))

writeFileSync(new URL('../cli/tailwind_css.blood', import.meta.url), `namespace hemowind.cli

// Made by tools/record-css.mjs from Tailwind CSS ${version}, which has the license in
// core/LICENSE-tailwindcss. Do not edit.

priv const TAILWIND: str = ${read('index.css')}

priv const TAILWIND_THEME: str = ${read('theme.css')}

priv const TAILWIND_PREFLIGHT: str = ${read('preflight.css')}
`)
