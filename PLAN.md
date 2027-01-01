# Hemowind plan

Hemowind reads your files, finds Tailwind CSS v4 classes, and writes the CSS for them. The goal is the same CSS as the official compiler, from one small program that needs no Node.

## Who it is for

Projects that use Tailwind without a JavaScript build: Django, Rails, Laravel, Go, Blood and plain HTML. The official program for them is 109 MB on Linux (v4.3.5, x64). React and Vite users already have a fast official setup and are not the first audience.

## What the prototype showed

The first prototype handled `block`, `flex`, `hidden`, `p-1`, `p-4` and `hover:`. On one sample, its command line and WebAssembly output both matched Tailwind CSS 4.3.5 exactly, after the theme variables.

- The WebAssembly module imports nothing, so it cannot reach files or the network.
- Sizes are 135 KB native and 27 KB WebAssembly. Both will grow a lot: the official compiler and scanner are about 38,000 lines.
- Speed has not been measured.

## How it works

1. **Scan** files for text that could be a class.
2. **Read the CSS input**: imports, `@theme`, `@utility`, `@custom-variant`, `@source`, `@apply`.
3. **Parse each class** into variants, utility, value and modifier. `hover:bg-red-500/50` has all four.
4. **Generate** the CSS for each class.
5. **Sort and print** in the official order.

Steps 2 to 5 live in `core/`, which has no system access. Only `cli/` reads and writes files.

## Version 0.1

- **In:** all built-in utilities and variants, arbitrary values such as `w-[37px]`, the default theme and reset styles, `@theme`, `@apply`, `@utility`, `@custom-variant`, `@source`, and a command line tool with watch mode.
- **Later:** minified output, older-browser fallbacks, npm and PyPI packages, a browser playground, built-in versions of popular plugins such as typography.
- **Out:** JavaScript plugins and `tailwind.config.js`. This excludes daisyUI at first.

## Milestones

Each milestone ends with a score: how many test cases match the official compiler exactly.

- [x] **0. Prove the path.** Native and WebAssembly builds match the official output for a few classes.
- [x] **1. Comparison suite.** 2,003 cases recorded from Tailwind's MIT-licensed tests. `npm run score` prints the score. Starting point: 8 of the 1,514 cases that expect CSS.
- [x] **2. CSS reader and theme.** Parses CSS, resolves imports, and supports `@theme`. The default theme and the reset styles print identically. Score: 66 of 1,521.
- [x] **3. Class parser and sorting.** All 8,972 class names from the official tests are split or refused the same way. Score: 76 of 1,521.
- [x] **4. Utilities.** All built-in utilities match, from layout and spacing to masks and shadows. Of the 399 utility cases, 346 match, and the others need `@utility` or `@apply` from milestone 6. Score: 499 of 1,521.
- [x] **5. Variants.** States, breakpoints, container queries, dark mode, `group`, `peer`, `has` and `not`. All built-in variants match. Of the 815 variant cases, 810 match, and the others need `@custom-variant` from milestone 6. Score: 1,316 of 1,521.
- [x] **6. Custom CSS.** `@apply`, `@utility`, `@custom-variant`, `@variant`, `@source inline()` and the theme functions. All recorded cases match. Score: 1,521 of 1,521.
- [x] **7. File scanner and watch mode.** Respect `.gitignore` and `@source`. Done when three real open-source projects give the same CSS as the official compiler. Checked with [shadcn-admin](https://github.com/satnaing/shadcn-admin/tree/bea1152), [Next.js SaaS Starter](https://github.com/nextjs/saas-starter/tree/6e33e58) and [Magic UI](https://github.com/magicuidesign/magicui/tree/d9bc8c7).
- [ ] **8. Release 0.1.** Programs for macOS, Linux and Windows, measured size and speed, continuous integration. Done when a clean machine can install and build a page.

## Risks

- **Tailwind keeps changing.** Target one version at a time and state it. The comparison suite shows what each update breaks.
- **Blood is early pre-alpha.** The compiler is pinned to 0.0.30. Upgrade on purpose, in separate changes.
- **Plugins matter to some teams.** Say clearly in the README what does not work.
- **The official tests check optimized CSS.** They run output through Lightning CSS first. We compare with the compiler's direct output instead, and treat optimizing as later work.
- **Name and trademark.** [Tailwind's brand rules](https://tailwindcss.com/brand) ask for a distinct name and no implied endorsement.
