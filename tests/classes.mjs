// Checks that Hemowind splits class names into the same parts as Tailwind CSS.
//
//   npm run classes
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

const folder = new URL('./classes/', import.meta.url)
const groups = JSON.parse(readFileSync(new URL('registries.json', folder), 'utf8')).map((r) => ({ ...r, names: [], want: [] }))
for (const line of readFileSync(new URL('classes.jsonl', folder), 'utf8').trim().split('\n')) {
  const { registry, name, classes } = JSON.parse(line)
  groups[registry].names.push(name)
  groups[registry].want.push(classes)
}
const input = JSON.stringify(groups.map(({ want, ...group }) => group))
const program = new URL('../build/checks', import.meta.url).pathname
const got = JSON.parse(execFileSync(program, { input, encoding: 'utf8', maxBuffer: 1 << 28 }))

let total = 0, refused = 0, wrong = 0
groups.forEach((group, g) => group.names.forEach((name, i) => {
  total++
  if (!group.want[i].length) refused++
  if (isDeepStrictEqual(got[g][i], group.want[i])) return
  if (wrong++ < 5) console.log(`${name}\n  want ${JSON.stringify(group.want[i])}\n  got  ${JSON.stringify(got[g][i])}`)
}))
console.log(`${total - wrong} of ${total} class names are read the same way. Tailwind refuses ${refused} of them.`)
if (wrong) process.exit(1)
