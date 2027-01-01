# Hemowind

A compiler for Tailwind CSS v4 classes, written in [Blood](https://blood-lang.org). One small program, no Node.

**Status: prototype.** It handles three utilities and the `hover:` variant. Do not use it yet. See [PLAN.md](PLAN.md).

```sh
echo '<div class="flex hover:block">' | ./build/hemowind
```

## Develop

You need Blood 0.0.30, Node 22, and `clang` with `wasm-ld`. Node only runs the comparison with the official compiler.

```sh
blood test        # unit tests
npm run build     # command line program and WebAssembly module
npm run score     # how many cases match Tailwind CSS exactly
```

- `core/` turns CSS and class names into CSS. It has no file or network access.
- `cli/` is the command line program.
- `cabi/` is the WebAssembly entry point.
- `tests/cases/` holds 2,003 cases recorded from Tailwind CSS 4.3.5.

### The score

`npm run score` runs every case through the WebAssembly build and compares the CSS character by character.

- `npm run score -- --show "sr-only"` prints the first failing case with that name.
- `npm run score -- --check` fails if a case that used to match no longer does. CI runs this.
- `npm run score -- --update` saves a new baseline after an improvement.

To record cases again, for example for a newer Tailwind CSS, run `npm install` and follow the steps at the top of `tools/record-cases.mjs`. Cases that need JavaScript plugins or config files are left out.

Hemowind is unofficial. It is not affiliated with or endorsed by Tailwind Labs. Tailwind CSS is a trademark of Tailwind Labs Inc.

The cases in `tests/cases/` come from Tailwind CSS and are covered by [its MIT license](tests/cases/LICENSE).
