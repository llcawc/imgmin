# imgmin API

The package is ESM. See the [English README](../README.md) or [Russian README](../README.ru.md) for Node.js requirements, native dependencies and format limitations.

```typescript
import { optimizeImages } from "@pasmurno/imgmin";

const results = await optimizeImages("./images", "./optimized", {
  configPath: "./examples/config-example.json",
  quality: 85,
  convertWebp: true,
});
```

## Entry points

- `optimizeImages(input, outputDirectory, options?, onProgress?, onError?)` accepts a file or directory and returns a promise of one result per scanned input. For a directory, all files are scanned: supported images are optimized or converted, while other files are copied unchanged. The optional error callback receives the error and input path; the progress callback receives counts, percentage and the current filename when available. An invalid configuration, missing input or invalid destination rejects the batch.
- `getDefaultConfig()` returns an independent copy of the configuration.
- `scanImages(directory, recursive = true)` lists candidate files by extension, without reading image headers.
- `Processor` and `processImagesLow` accept a complete `ImgminConfig` object. The processor is also available from `@pasmurno/imgmin/processor`.

## Options and results

`ImageProcessingOptions` accepts `configPath`, `quality` (JPEG), `removeMetadata`, `convertWebp`, `convertAvif`, `workers`, `recursive` and `dryRun`. `recursive` defaults to `true` for directory processing; set it to `false` to scan only the top-level input directory. The older `config` path alias is still accepted. Configuration JSON is optional and can override just the fields you need; explicitly passed API options take precedence.

The [example JSON](../examples/config-example.json) shows the format. Each conversion has an independent quality (WebP 80, AVIF 60). PNG's `compressionLevel` accepts 1–9 for configuration compatibility; levels 8–9 are capped at OptiPNG level 7. Set `output.preserveStructure` to false for flat output or `output.suffix` to insert text before the extension. `formats.svg.minify: false` copies SVG bytes unchanged. Non-image files are copied unchanged; `output.preserveStructure` applies to those copies as well.

Each `ImageOptimizationResult` includes the input and primary output paths and byte counts, the input format, elapsed time in milliseconds, percent reduction and a status:

- `success`: the primary output was written or matched an identical existing file. `conversions`, when present, lists each completed WebP or AVIF output separately.
- `skipped`: dry run only; `outputPath` is planned and `outputSize` is the original size, not an estimate.
- `error`: the associated `error` message explains the failure. The batch continues. If writing stopped after a primary file or conversion succeeded, the result retains its recorded size and completed conversions.

Copied non-image files use the same `success`/`error` statuses and report the copied file as the primary output. Their `outputSize` equals the input size and `ratio` is `0`.

A result may include `warnings` when the original was kept to preserve image properties. The API does not exit the process. Callers should inspect statuses as well as catch batch-level rejections.

---

## License

MIT © 2026 pasmurno by [llcawc](https://github.com/llcawc). Made with ❤️ for beautiful architecture.
