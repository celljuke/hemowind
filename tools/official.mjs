// Runs a copy of Tailwind CSS's own test suite, so that the recorders can log what it does.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/// Copies the compiler out of `checkout`, which must be the same version as the npm package here.
export function copyOfficial(checkout) {
  if (!checkout) throw new Error('give the path of a tailwindcss checkout')
  const version = JSON.parse(readFileSync(join(checkout, 'packages/tailwindcss/package.json'))).version
  const installed = JSON.parse(readFileSync(new URL('../node_modules/tailwindcss/package.json', import.meta.url))).version
  if (version !== installed) throw new Error(`checkout is ${version} but npm package is ${installed}`)
  const work = mkdtempSync(join(tmpdir(), 'hemowind-'))
  for (const name of ['tailwindcss', '@tailwindcss-node']) {
    cpSync(join(checkout, 'packages', name), join(work, 'packages', name), {
      recursive: true,
      filter: (path) => !path.includes('node_modules'),
    })
  }
  return { work, version }
}

/// Runs the copied tests, or only those in `files`.
export function runTests(work, files = []) {
  writeFileSync(join(work, 'package.json'), JSON.stringify({ private: true, type: 'module' }))
  const npm = (...args) => execFileSync('npm', args, { cwd: work, stdio: ['ignore', 'ignore', 'inherit'] })
  npm('install', '--ignore-scripts', '--legacy-peer-deps', '--no-audit', '--no-fund', 'vitest@4.1.10', 'lightningcss@1.33.0',
    'dedent@1', 'magic-string@1', '@jridgewell/remapping@2', 'source-map-js@1')
  try {
    execFileSync('npx', ['vitest', 'run', '--root', 'packages/tailwindcss', '--reporter=dot',
      '--exclude', '**/*.spec.ts', ...files], { cwd: work, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 })
  } catch (error) {
    // A few official tests need their Rust scanner or a patched dependency. Calls are logged anyway.
    console.log(String(error.stdout).split('\n').filter((l) => /^\s*(Test Files|Tests)\s/.test(l)).join('\n'))
  }
}
