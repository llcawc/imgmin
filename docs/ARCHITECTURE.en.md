# imgmin architecture

The CLI and public Node.js API share the same configuration loader and processor. The CLI additionally parses arguments, prints results and selects the exit code. No Gulp installation is required.

1. [CLI](../src/cli.ts) maps arguments to [API options](../src/types/index.ts).
2. [Configuration](../src/config/config-manager.ts) merges explicit options, JSON and defaults; the schema validates the result.
3. [Processor](../src/processor/processor.ts) enumerates inputs, plans destination paths before starting concurrent workers, and reports per-file outcomes. It uses exclusive writes and accepts byte-identical files on reruns.
4. [Engine adapter](../src/optimizers/psimage-engine.ts) checks image headers with Sharp and passes a buffered Vinyl object to the public psimage Transform. psimage owns the encoder pipeline; imgmin owns fallback to the original and the rules for when encoding is allowed.
5. [Build configuration](../tsdown.config.ts) bundles the API, CLI module and processor entry points with declarations. The [executable launcher](../bin/imgmin.js) calls the bundled CLI.

The [English README](../README.md) and [Russian README](../README.ru.md) define observable file handling, format restrictions and CLI behavior. The [API reference](./API.en.md) describes options and results.

---

## License

MIT © 2026 pasmurno by [llcawc](https://github.com/llcawc). Made with ❤️ for beautiful architecture.


