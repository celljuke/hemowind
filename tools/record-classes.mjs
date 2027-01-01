// Records how Tailwind CSS splits class names into their parts.
//
//   npm install
//   git clone --depth 1 -b v4.3.5 https://github.com/tailwindlabs/tailwindcss /tmp/tailwind
//   node tools/record-classes.mjs /tmp/tailwind
//
// It logs every class that the official parser tests parse, then parses every class that
// tests/cases/ uses. Each answer depends on which utilities and variants exist, so those are
// recorded too.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { copyOfficial, runTests } from './official.mjs'

const { work } = copyOfficial(process.argv[2])
const source = join(work, 'packages/tailwindcss/src')
const log = join(work, 'classes.jsonl')
const entry = join(source, 'design-system.ts')
const marker = '  return designSystem\n}'
const original = readFileSync(entry, 'utf8')
if (original.split(marker).length !== 2) throw new Error('buildDesignSystem() has changed')
writeFileSync(entry, `import { appendFileSync as __append } from 'node:fs'\nlet __registries = new Map<string, number>()\n` + original.replace(marker, `
  let parse = designSystem.parseCandidate
  designSystem.parseCandidate = (name) => {
    let classes = parse(name)
    let registry = JSON.stringify({
      prefix: designSystem.theme.prefix ?? '',
      statics: designSystem.utilities.keys('static'),
      functionals: designSystem.utilities.keys('functional'),
      variants: Array.from(designSystem.variants.entries(), ([name, v]) => ({
        name, kind: v.kind, order: v.order, compounds: v.compounds, compounds_with: v.compoundsWith,
      })),
    })
    let known = __registries.has(registry)
    if (!known) __registries.set(registry, __registries.size)
    __append(${JSON.stringify(log)}, JSON.stringify({
      file: __registries.get(registry), name, classes, registry: known ? undefined : JSON.parse(registry),
    }) + '\\n')
    return classes
  }
${marker}`))

const cases = new URL('../tests/cases/', import.meta.url)
const names = new Set()
for (const file of readdirSync(cases).filter((f) => f.endsWith('.jsonl'))) {
  for (const line of readFileSync(new URL(file, cases), 'utf8').trim().split('\n')) {
    for (const name of JSON.parse(line).candidates) names.add(name)
  }
}
// This goes into the same test file, because each test file starts with an empty log.
const test = join(source, 'candidate.test.ts')
writeFileSync(test, readFileSync(test, 'utf8') + `
test('classes from the other tests', async () => {
  let designSystem = await __unstable__loadDesignSystem('@tailwind utilities')
  for (let name of ${JSON.stringify([...names])}) designSystem.parseCandidate(name)
})
`)
runTests(work, ['src/candidate.test.ts'])

const registries = []
const lines = new Set()
for (const line of readFileSync(log, 'utf8').trim().split('\n')) {
  const { file, name, classes, registry } = JSON.parse(line)
  if (registry) registries[file] = registry
  lines.add(JSON.stringify({ registry: file, name, classes: classes.map(({ raw, ...rest }) => rest) }))
}
const out = new URL('../tests/classes/', import.meta.url)
mkdirSync(out, { recursive: true })
writeFileSync(new URL('registries.json', out), '[\n' + registries.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n')
// Some official tests shuffle their classes, so sort them to get the same file each time.
writeFileSync(new URL('classes.jsonl', out), [...lines].sort().join('\n') + '\n')
console.log(`${lines.size} classes, ${registries.length} registries`)
