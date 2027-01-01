# Working on Hemowind

You need Blood 0.0.30, Node 22, and `clang` with `wasm-ld`. Node only runs the comparison with the official compiler.

```sh
blood test        # unit tests
npm run build     # command line program and WebAssembly module
npm run score     # how many cases match Tailwind CSS exactly
npm run classes   # whether class names are split like Tailwind CSS does
tests/page.sh build/hemowind   # builds a small page, and tries --watch
```

- `core/` turns CSS and class names into CSS. It has no file or network access.
- `files/` finds the files to search for class names.
- `cli/` is the command line program.
- `cabi/` is the WebAssembly entry point.
- `checks/` is a small program that `npm run classes` uses. It can also print the class names in a text, or the files that a search finds.
- `examples/` holds small projects that use Hemowind. CI builds their CSS.
- `assets/` holds the banner and Hemo, the mascot.
- `tests/cases/` holds 2,011 cases recorded from Tailwind CSS 4.3.5.
- `tests/classes/` holds 8,972 class names, with how Tailwind CSS 4.3.5 splits or refuses them.

## Release

1. Set `VERSION` in `cli/main.blood`, and describe the changes in `CHANGELOG.md`.
2. Push a tag such as `v0.1.0`. The release workflow builds the programs, tries them, and makes a draft release.
3. Check the draft on GitHub, and publish it.

## The score

`npm run score` runs every case through the WebAssembly build and compares the CSS character by character.

- `npm run score -- --show "sr-only"` prints the first failing case with that name.
- `npm run score -- --check` fails if a case that used to match no longer does. CI runs this.
- `npm run score -- --update` saves a new baseline after an improvement.

To record cases again, for example for a newer Tailwind CSS, run `npm install` and follow the steps at the top of `tools/record-cases.mjs`, `tools/record-theme.mjs` and `tools/record-classes.mjs`. `tools/record-utilities.mjs` makes `core/utility_tables.blood`, the list of utilities that only fill in a value, and `tools/record-old-theme.mjs` makes `core/old_theme_table.blood`, the theme values of Tailwind CSS v3. `tools/record-css.mjs` makes `cli/tailwind_css.blood`, the stylesheets of Tailwind CSS. Cases that need JavaScript plugins or config files are left out.
