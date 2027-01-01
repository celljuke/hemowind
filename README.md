# Hemowind

A compiler for Tailwind CSS v4 classes, written in [Blood](https://blood-lang.org). One small program, no Node.

**Status: prototype.** It handles five utilities and the `hover:` variant. Do not use it yet. See [PLAN.md](PLAN.md).

```sh
echo '<div class="flex p-4 hover:flex">' | ./build/hemowind
```

## Develop

You need Blood 0.0.30, Node 22 (only to compare with the official compiler), and `clang` with `wasm-ld`.

```sh
blood test
mkdir -p build
blood build hemowind.cli.main -o build/hemowind
blood build hemowind.cabi --target wasm32-unknown-unknown --emit cdylib -o build/hemowind.wasm
npm install
npm run compare
```

- `core/` turns text into CSS. It has no file or network access.
- `cli/` is the command line program.
- `cabi/` is the WebAssembly entry point.
- `tests/` compares our output with the official compiler.

Hemowind is unofficial. It is not affiliated with or endorsed by Tailwind Labs. Tailwind CSS is a trademark of Tailwind Labs Inc.
