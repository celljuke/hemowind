// Writes core/utility_tables.blood: the utilities that follow a simple pattern in Tailwind CSS.
//
//   npm install
//   git clone --depth 1 -b v4.3.5 https://github.com/tailwindlabs/tailwindcss /tmp/tailwind
//   node tools/record-utilities.mjs /tmp/tailwind
//
// It calls the official code for each utility with placeholders instead of values. Utilities that
// do more than fill in a value are listed at the end: core/utilities.blood has to handle those.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { copyOfficial, runTests } from './official.mjs'

const { work, version } = copyOfficial(process.argv[2])
const source = join(work, 'packages/tailwindcss/src')
const log = join(work, 'utilities.json')
const entry = join(source, 'utilities.ts')

let code = readFileSync(entry, 'utf8')
function insert(before, text) {
  if (code.split(before).length !== 2) throw new Error(`utilities.ts has changed: ${before}`)
  code = code.replace(before, () => before + text)
}
insert('export class Utilities {', '\n  log: any[] = []')
for (const [name, type, kind] of [
  ['functionalUtility', 'UtilityDescription', 'value'],
  ['colorUtility', 'ColorUtilityDescription', 'color'],
]) insert(`function ${name}(classRoot: string, desc: ${type}) {`, ` utilities.log.push({ kind: '${kind}', root: classRoot, desc });`)
writeFileSync(entry, code)

writeFileSync(join(source, 'record.test.ts'), `
import { writeFileSync } from 'node:fs'
import { test } from 'vitest'
import { Theme, ThemeOptions } from './theme'
import { createUtilities } from './utilities'
import { registerLegacyUtilities } from './compat/legacy-utilities'

let theme = new Theme()
theme.add('--spacing', '1px', ThemeOptions.INLINE)
theme.add('--default-border-width', 'BORDER_WIDTH', ThemeOptions.INLINE)
theme.add('--default-transition-timing-function', 'TIMING', ThemeOptions.INLINE)
theme.add('--default-transition-duration', 'DURATION', ThemeOptions.INLINE)
theme.add('--default-ring-width', 'RING_WIDTH', ThemeOptions.INLINE)
theme.add('--default-ring-color', 'RING_COLOR', ThemeOptions.INLINE)
for (let name of ['--scale-VALUE', '--inset-shadow-VALUE']) theme.add(name, 'VALUE', ThemeOptions.INLINE)
let utilities: any = createUtilities(theme)
registerLegacyUtilities({ theme, utilities } as any)
let properties: Record<string, string> = {}

function text(nodes: any[]): string {
  return nodes.map((node) => {
    if (node.value === undefined && node.kind === 'declaration') return ''
    if (node.kind === 'declaration') return node.property + ':' + node.value + ';'
    if (node.kind === 'rule') return node.selector + '{' + text(node.nodes) + '}'
    if (node.kind === 'at-rule') return node.name + ' ' + node.params + '{' + text(node.nodes) + '}'
    let names = node.nodes.map((property: any) => {
      let css = text(property.nodes)
      if ((properties[property.params] ??= css) !== css) throw new Error(property.params + ' has two definitions')
      return property.params
    })
    return '@needs ' + names.join(' ') + ';'
  }).join('')
}
/// The CSS with VALUE where the value goes, or null when it depends on the value.
function template(handle: any) {
  let of = (value: string) => text(handle(value, null) ?? [])
  let css = of('VALUE')
  for (let value of ['OTHER', '0', '#123', '10px 20px', 'a, b']) if (of(value) !== css.replaceAll('VALUE', () => value)) return null
  return css
}
/// How a plain value such as 8 is written, by the smallest step that is allowed.
function bare(handle: any) {
  if (!handle) return { step: 'None', format: '' }
  let of = (value: string, fraction: string | null = null) => handle({ value, fraction }) ?? null
  let allowed = ['0', '1', '8', '800', '0.25', '0.3', '8%', 'a'].filter((value) => of(value) !== null).join(' ')
  let step = ({ '0 1 8 800': 'Whole', '1 8 800': 'Positive', '0 1 8 800 0.25': 'Quarter' } as any)[allowed]
  if (!step) return null
  let format = of('8').replace('8', 'VALUE')
  for (let value of ['1', '800']) if (of(value) !== format.replace('VALUE', value)) return null
  return { step, format }
}
test('record', () => {
  let out: any = { templates: [], patterns: [], colors: [], other: [], properties }
  let known = new Set()
  for (let name of utilities.keys('static')) {
    if (name !== 'container') out.templates.push([name, text(utilities.get(name).find((u: any) => u.kind === 'static').compileFn())])
  }
  for (let { kind, root, desc } of utilities.log) {
    known.add(root)
    if (desc.supportsNegative) known.add('-' + root)
    for (let [name, nodes] of Object.entries(desc.staticValues ?? {})) out.templates.push([root + ' ' + name, text(nodes as any)])
    if (kind === 'color') {
      out.colors.push([root, desc.themeKeys.join(' ')])
      out.templates.push([root + ' *', template(desc.handle)])
    } else if (kind === 'value') {
      let css = template(desc.handle)
      if (css === null) {
        let zero = text(desc.handle('0', null))
        if (!root.startsWith('space-')) { out.other.push(root); continue }
        css = text(desc.handle('VALUE', null))
        out.templates.push([root + ' (0)', zero])
      }
      out.templates.push([root + ' *', css])
      let b = bare(desc.handleBareValue)
      if (!b) out.other.push(root + ' (plain values)')
      out.patterns.push({
        root, keys: (desc.themeKeys ?? []).join(' '), negative: !!desc.supportsNegative, fractions: !!desc.supportsFractions,
        without: desc.defaultValue === undefined ? 'THEME' : desc.defaultValue ?? '', ...b ?? { step: 'None', format: '' },
      })
    }
  }
  // The same as what colorUtility() does.
  known.add('fill')
  out.colors.push(['fill', '--fill --color'])
  out.templates.push(['fill *', 'fill:VALUE;'])
  // The older names of some utilities are written in full in the official code, but follow the same pattern.
  for (let [root, newer] of [['flex-shrink', 'shrink'], ['flex-grow', 'grow']]) {
    known.add(root)
    out.patterns.push({ ...out.patterns.find((p: any) => p.root === newer), root })
    out.templates.push([root + ' *', out.templates.find((t: any) => t[0] === newer + ' *')[1]])
  }
  for (let name of utilities.keys('functional')) if (!known.has(name)) out.other.push(name)
  // Parts of utilities that do more than fill in a value.
  for (let [key, root, value] of [
    ['scale *', 'scale', { kind: 'named', value: 'VALUE' }],
    ['scale []', 'scale', { kind: 'arbitrary', value: 'VALUE' }],
    ['transform ()', 'transform', null],
    ['transform *', 'transform', { kind: 'arbitrary', value: 'VALUE' }],
    ['font weight', 'font', { kind: 'arbitrary', value: 'VALUE', dataType: 'number' }],
    ...['filter', 'backdrop-filter'].flatMap((root) => [
      [root + ' ()', root, null], [root + ' *', root, { kind: 'arbitrary', value: 'VALUE' }], [root + ' none', root, { kind: 'named', value: 'none' }],
    ]),
    ['duration *', 'duration', { kind: 'arbitrary', value: 'VALUE' }],
    ...['text-shadow', 'shadow', 'inset-shadow'].map((root) => [root + ' none', root, { kind: 'named', value: 'none' }]),
    ...['text-shadow', 'shadow', 'inset-shadow', 'drop-shadow'].flatMap((root) => [
      [root + ' inherit', root, { kind: 'named', value: 'inherit' }],
      [root + ' color', root, { kind: 'arbitrary', value: 'VALUE', dataType: 'color' }],
      [root + ' size', root, { kind: root === 'inset-shadow' ? 'named' : 'arbitrary', value: 'VALUE' }],
    ]),
    ...utilities.keys('functional').filter((root: string) => !known.has(root)).flatMap((root: string) => ['color', 'length'].map((dataType) =>
      [root + (dataType === 'color' ? ' color' : ' size'), root, { kind: 'arbitrary', value: 'VALUE', dataType }])).filter(([, root]: any) =>
      /^(border|from|via|to|stroke|decoration|outline|ring|inset-ring|ring-offset|mask-.*-from|mask-.*-to)(-|$)/.test(root)),
  ] as any[]) out.templates.push([key, text(utilities.get(root).find((u: any) => u.kind === 'functional').compileFn({ value, modifier: null }))])
  writeFileSync(${JSON.stringify(log)}, JSON.stringify(out))
})
`)
runTests(work, ['src/record.test.ts'])

const { templates, patterns, colors, properties, other } = JSON.parse(readFileSync(log, 'utf8'))
const q = (text) => JSON.stringify(text).replaceAll('$', '\\$')
const list = (name, type, items) => `priv const ${name}: [${type}; ${items.length}] = [\n${items.map((item) => `    ${item},\n`).join('')}]\n`
writeFileSync(new URL('../core/utility_tables.blood', import.meta.url), `// Made by tools/record-utilities.mjs from Tailwind CSS ${version}. Do not edit.
namespace hemowind

/// The CSS of each utility. A key is a whole class name such as \`flex\`, a name with a value that only
/// it knows such as \`z auto\`, or a name with \`*\` when VALUE stands for the value. The other keys are for
/// utilities that need more than one of these.
/// \`@needs\` lists the entries of [[PROPERTIES]] that the CSS needs.
${list('TEMPLATES', '(str, str)', templates.map(([name, css]) => `(${q(name)}, ${q(css)})`))}
/// The utilities that take a value.
${list('PATTERNS', 'Pattern', patterns.map((p) => `Pattern { root: ${q(p.root)}, keys: ${q(p.keys)}, negative: ${p.negative}, fractions: ${p.fractions}, without: ${q(p.without)}, step: .${p.step}, format: ${q(p.format)} }`))}
/// The utilities that take a color, with the theme namespaces that they read.
${list('COLORS', '(str, str)', colors.map(([root, keys]) => `(${q(root)}, ${q(keys)})`))}
/// The contents of \`@property\` rules.
${list('PROPERTIES', '(str, str)', Object.entries(properties).map(([name, css]) => `(${q(name)}, ${q(css)})`))}`)
console.log(`${templates.length} templates, ${patterns.length} patterns, ${colors.length} colors, ${Object.keys(properties).length} properties`)
console.log(`Not in the tables: ${other.join(', ')}`)
