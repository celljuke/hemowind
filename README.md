# Hemowind

A compiler for Tailwind CSS v4 classes, written in [Blood](https://blood-lang.org). One small program, no Node.

**Status: early.** It reads Tailwind stylesheets: imports, `@theme`, prefixes, `--theme()`, `--spacing()`, `--alpha()` and nested rules. It reads every kind of class name and sorts the CSS in Tailwind's order. It knows all utilities that Tailwind has built in, such as `m-4`, `text-sm/6`, `bg-red-500/50` and `shadow-lg`. It also knows all built-in variants, such as `hover:`, `md:`, `dark:`, `@sm:`, `group-hover:` and `not-disabled:`. You can write your own CSS with `@apply`, `@utility`, `@custom-variant`, `@variant` and `@source inline()`, and old `theme(colors.red.500)` paths still work. It finds the class names in your files, and can build again when they change. JavaScript plugins and config files (`@plugin` and `@config`) do not work yet, and neither do minifying and source maps. It ignores classes that it does not know. There is no release yet. See [PLAN.md](PLAN.md).

## Use

```css
/* app.css */
@import "tailwindcss";
```

```sh
./build/hemowind -i app.css -o dist/app.css
./build/hemowind -i app.css -o dist/app.css --watch
```

`./build/hemowind --help` lists all options.

- It searches the current folder, or the one you give with `--cwd`. It leaves out what Git ignores, `node_modules`, and files such as images and lock files. `@source "../lib"`, `@source not "./old"` and `source(none)` work as in Tailwind CSS.
- `@import "tailwindcss"` always gives Tailwind CSS 4.3.5, which is built in. Other imports can be files, or packages in `node_modules`.
- `--watch` looks for changes four times a second. `--poll 1000` makes it look once a second.
- A Tailwind feature that does not work, such as `@plugin`, stops with an error instead of giving wrong CSS.

## Develop

You need Blood 0.0.30, Node 22, and `clang` with `wasm-ld`. Node only runs the comparison with the official compiler.

```sh
blood test        # unit tests
npm run build     # command line program and WebAssembly module
npm run score     # how many cases match Tailwind CSS exactly
npm run classes   # whether class names are split like Tailwind CSS does
```

- `core/` turns CSS and class names into CSS. It has no file or network access.
- `files/` finds the files to search for class names.
- `cli/` is the command line program.
- `cabi/` is the WebAssembly entry point.
- `checks/` is a small program that `npm run classes` uses. It can also print the class names in a text, or the files that a search finds.
- `tests/cases/` holds 2,011 cases recorded from Tailwind CSS 4.3.5.
- `tests/classes/` holds 8,972 class names, with how Tailwind CSS 4.3.5 splits or refuses them.

### The score

`npm run score` runs every case through the WebAssembly build and compares the CSS character by character.

- `npm run score -- --show "sr-only"` prints the first failing case with that name.
- `npm run score -- --check` fails if a case that used to match no longer does. CI runs this.
- `npm run score -- --update` saves a new baseline after an improvement.

To record cases again, for example for a newer Tailwind CSS, run `npm install` and follow the steps at the top of `tools/record-cases.mjs`, `tools/record-theme.mjs` and `tools/record-classes.mjs`. `tools/record-utilities.mjs` makes `core/utility_tables.blood`, the list of utilities that only fill in a value, and `tools/record-old-theme.mjs` makes `core/old_theme_table.blood`, the theme values of Tailwind CSS v3. `tools/record-css.mjs` makes `cli/tailwind_css.blood`, the stylesheets of Tailwind CSS. Cases that need JavaScript plugins or config files are left out.

### Differences from Tailwind CSS

Hemowind aims for the same CSS, character by character. Tailwind CSS 4.3.5 loses or changes your CSS in four rare cases, and Hemowind does not copy those:

- Rules next to an unused `@theme` in the same `@layer` disappear.
- `* > a { &:hover { ... } }` becomes `:hover { ... }`.
- An empty `@keyframes` in `@theme` removes another animation that is in use.
- In at-rules such as `@page`, all but the first declaration after a nested rule disappear.

Each has a test in `core/compile_tests.blood`.

Searching for files differs in three ways:

- The output file is not searched, so old class names do not stay in it.
- A `@source` folder that does not exist finds nothing. Tailwind CSS can search the whole project instead.
- A `@source` that treats a file as a folder, such as `index.js/*.html`, finds nothing.

## License

Hemowind is MIT licensed. Parts of `core/` and `files/` follow the source of Tailwind CSS, and `cli/tailwind_css.blood` is a copy of its stylesheets. It is covered by [its MIT license](core/LICENSE-tailwindcss).

Hemowind is unofficial. It is not affiliated with or endorsed by Tailwind Labs. Tailwind CSS is a trademark of Tailwind Labs Inc.

The cases in `tests/cases/` and `tests/classes/` come from Tailwind CSS and are covered by [its MIT license](tests/cases/LICENSE).
