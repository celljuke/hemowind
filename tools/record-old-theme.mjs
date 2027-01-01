// Writes core/old_theme_table.blood: the theme that Tailwind CSS v3 had, which `theme(spacing.4)` can still read.
//
//   node tools/record-old-theme.mjs
import { writeFileSync } from 'node:fs'
import defaults from 'tailwindcss/defaultTheme'

// Stands for everything in another part of the theme.
const part = (name) => ({ [`@${name}`]: '' })
const read = (value) => (typeof value === 'function' ? value({ theme: part }) : value)

// Since v4, these also read variables from `@theme`. Tailwind has the same list in compat/config/create-compat-config.ts.
const sections = { ...defaults, colors: part('--color') }
for (const name of ['transitionDuration', 'transitionTimingFunction']) sections[name] = { ...sections[name], DEFAULT: null }
const more = {
  fontSize: '--text', boxShadow: '--shadow', animation: '--animate', aspectRatio: '--aspect', borderRadius: '--radius', screens: '--breakpoint',
  letterSpacing: '--tracking', lineHeight: '--leading', maxWidth: '--container',
  transitionDuration: '--default-transition-duration', transitionTimingFunction: '--default-transition-timing-function',
}

const quote = (text) => JSON.stringify(text).replaceAll('$', '\\$')
const rows = Object.entries(sections).map(([name, section]) => {
  const lines = Object.entries({ ...read(section), ...(more[name] && part(more[name])) }).flatMap(([key, value]) => {
    if (key.startsWith('@')) return [key]
    if (typeof value === 'function' || value === null || value === undefined) return []
    if (!Array.isArray(value)) return typeof value === 'object' ? [] : [`${key}=${value}`]
    const items = value.flatMap((item, i) => (typeof item === 'object' ? Object.entries(item).map(([k, v]) => `${key} ${i} ${k}=${v}`) : [`${key} ${i}=${item}`]))
    return [`${key}=*${value.length === 2 ? value[0] : value.join(', ')}`, ...items]
  })
  return `    (${quote(name)}, ${quote(lines.join('\n'))}),`
})
writeFileSync(new URL('../core/old_theme_table.blood', import.meta.url), `namespace hemowind

// Written by tools/record-old-theme.mjs. Do not edit.

/// The parts of the v3 theme. Each line is a key and its value, or \`@\` and the name of another part
/// or theme namespace whose values belong here too. A \`*\` after the \`=\` marks a list, and
/// \`xs 0\` is its first item.
priv const OLD_THEME: [(str, str); ${rows.length}] = [
${rows.join('\n')}
]
`)
