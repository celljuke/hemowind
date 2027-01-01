<p align="center">
  <img src="assets/banner.svg" alt="hemowind: your Tailwind CSS classes, compiled in a heartbeat" width="100%">
</p>

<p align="center">
  <a href="https://github.com/celljuke/hemowind/releases/latest"><img src="https://img.shields.io/github/v/release/celljuke/hemowind?style=for-the-badge&color=c8102e&labelColor=3b0613" alt="Latest release"></a>
  <a href="https://github.com/celljuke/hemowind/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/celljuke/hemowind/ci.yml?branch=main&style=for-the-badge&label=tests&labelColor=3b0613" alt="Tests"></a>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.5-ffc857?style=for-the-badge&labelColor=3b0613" alt="Tailwind CSS 4.3.5">
  <a href="https://blood-lang.org"><img src="https://img.shields.io/badge/written_in-Blood-c8102e?style=for-the-badge&labelColor=3b0613" alt="Written in Blood"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-fff4ea?style=for-the-badge&labelColor=3b0613" alt="MIT license"></a>
</p>

**Tailwind CSS v4 without Node.** Hemowind finds the classes in your files and writes the CSS for them. It is one 1.3 MB program with no dependencies, and its CSS matches the official compiler's, character by character.

It is made for Django, Rails, Laravel, Go, plain HTML, and any other project that wants Tailwind but not a `node_modules` folder.

**[Try it in your browser](https://hemowind.vercel.app)**, or read [the docs](https://hemowind.vercel.app/#docs).

## Get it

On macOS and Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/celljuke/hemowind/main/install.sh | sh
```

<details>
<summary>Windows, other folders and other versions</summary>

**Windows:** download `hemowind-windows-x64.zip` from the [latest release](https://github.com/celljuke/hemowind/releases/latest) and unpack it. Windows support is experimental. The program is not signed, so Windows can show a warning.

**Other folders and versions:** the command puts `hemowind` in `~/.local/bin`. The top of [install.sh](install.sh) says how to change that.

</details>

## Use it

Make a stylesheet, and write your classes:

```css
/* app.css */
@import "tailwindcss";

@theme {
  --color-brand: oklch(0.6 0.2 20);
}
```

```html
<link rel="stylesheet" href="dist/app.css">
<button class="rounded-full bg-brand px-4 hover:bg-brand/80">Hello</button>
```

Then start Hemowind, and leave it running while you work:

```sh
hemowind -i app.css -o dist/app.css --watch
```

Leave out `--watch` to build once. `hemowind --help` shows the rest.

The [examples](examples) are small projects for plain HTML, Go, Django and Rails.

## Small and fast

The official program without Node is 109 MB on Linux. Hemowind is 1.3 MB.

| Time for one build | Hemowind | Tailwind CSS 4.3.5 | |
| --- | ---: | ---: | --- |
| [Next.js SaaS Starter](https://github.com/nextjs/saas-starter/tree/6e33e58), 52 KB of CSS | **14 ms** | 175 ms | 12 times as fast |
| [shadcn-admin](https://github.com/satnaing/shadcn-admin/tree/bea1152), 148 KB of CSS | **45 ms** | 262 ms | 6 times as fast |
| [Magic UI](https://github.com/magicuidesign/magicui/tree/d9bc8c7), 392 KB of CSS | **183 ms** | 432 ms | 2 times as fast |

<sub>Median of 11 runs from start to end, on a Linux x64 cloud machine with 4 processors. Both are the programs without Node. The CSS is the same, apart from Tailwind's license comment.</sub>

## What works

| | |
| --- | --- |
| ✅ **Every built-in class** | All utilities and variants, and your own values, such as `w-[37px]` and `bg-red-500/50` |
| ✅ **Your own design** | `@theme`, `@utility`, `@custom-variant`, `@variant`, `@apply`, prefixes and the theme functions |
| ✅ **Finding classes** | `@source` and `.gitignore`, in HTML, JavaScript, Vue, Svelte, ERB, Haml, Pug, Twig and more |
| ✅ **Imports** | `tailwindcss` is built in. Your own files and packages in `node_modules` work too |
| ✅ **Watch mode** | Builds again when a file changes |
| ❌ **Plugins and config files** | `@plugin` and `@config` need JavaScript. Hemowind stops with an error |
| ❌ **Minifying and source maps** | Not yet. See [the plan](PLAN.md) |

How do we know that the CSS is the same? Hemowind gives the same CSS for all 1,521 cases recorded from Tailwind's own tests, and reads all 8,972 class names from those tests in the same way. These checks run on every change.

<details>
<summary>Good to know</summary>

- Hemowind searches the current folder, or the one you give with `--cwd`. It leaves out what Git ignores, `node_modules`, and files such as images and lock files.
- `@import "tailwindcss"` always gives version 4.3.5, even if `node_modules` has another one.
- `--watch` looks for changes four times a second. `--poll 1000` makes it look once a second.

</details>

<details>
<summary>Where Hemowind differs on purpose</summary>

Tailwind CSS 4.3.5 loses or changes your CSS in four rare cases, and Hemowind does not copy those:

- Rules next to an unused `@theme` in the same `@layer` disappear.
- `* > a { &:hover { ... } }` becomes `:hover { ... }`.
- An empty `@keyframes` in `@theme` removes another animation that is in use.
- In at-rules such as `@page`, all but the first declaration after a nested rule disappear.

Each has a test in `core/compile_tests.blood`.

Searching for files differs in three ways:

- The output file is not searched, so old class names do not stay in it.
- A `@source` folder that does not exist finds nothing. Tailwind CSS can search the whole project instead.
- A `@source` that treats a file as a folder, such as `index.js/*.html`, finds nothing.

</details>

## Meet Hemo

<img src="assets/logo.svg" alt="Hemo, a drop of blood with flying goggles and a scarf in the wind" width="150" align="right">

Hemo is a drop of blood who likes to fly. The name comes from the Greek word for blood, and Blood is [the language](https://blood-lang.org) that Hemowind is written in. The wind is for Tailwind.

Want to help? [CONTRIBUTING.md](CONTRIBUTING.md) explains the code and the tests. If a class gives other CSS than the official compiler, please [open an issue](https://github.com/celljuke/hemowind/issues) with the class and both outputs.

<br clear="right">

## License

Hemowind is MIT licensed. Parts of `core/` and `files/` follow the source of Tailwind CSS, and `cli/tailwind_css.blood` is a copy of its stylesheets. It is covered by [its MIT license](core/LICENSE-tailwindcss).

Hemowind is unofficial. It is not affiliated with or endorsed by Tailwind Labs. Tailwind CSS is a trademark of Tailwind Labs Inc.

The cases in `tests/cases/` and `tests/classes/` come from Tailwind CSS and are covered by [its MIT license](tests/cases/LICENSE).
