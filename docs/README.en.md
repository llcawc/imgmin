# How the imgmin Application Works

This document explains the current imgmin source code in detail. If this description conflicts with the implementation, the source code is authoritative.

## 1. Overall Application Structure

imgmin is a TypeScript image-optimization package with two user interfaces: a CLI (command-line interface) and an API for Node.js programs. Both use the same processing core.

Flow: user → CLI (bin/imgmin.ts → src/cli.ts) or API (src/index.ts) → config/config-manager.ts → processor/processor.ts → file-scanner/ and optimizers/ → output files.

The CLI parses arguments and prints a summary; the API lets another program invoke processing. Processor coordinates work, the scanner discovers files, and the optimizer validates them with sharp and delegates encoding to psimage. Main sources: src/cli.ts, src/index.ts, src/processor/processor.ts, src/file-scanner/file-scanner.ts, src/optimizers/psimage-engine.ts, and src/config/.

## 2. Two Entry Points: CLI and API

### CLI

1. package.json maps the package command to its CLI entry point; during development bin/imgmin.ts runs through tsx.
2. bin/imgmin.ts reads arguments with process.argv.slice(2) and passes them to cli. For example, imgmin -i ./images -o ./out becomes an array of flags and paths.
3. src/cli.ts uses yargs to convert strings into argv.input, argv.output, argv.quality, and other fields. -i and --input are aliases.
4. The CLI checks input and output, calls loadConfig, and then processImages. It prints a summary afterward. Exit code 0 means success; 1 means an error. process.exitCode is set after asynchronous work.

### API

optimizeImages from src/index.ts accepts paths and options, loads settings, creates Processor, and returns a Promise containing ImageOptimizationResult objects. It returns data to the calling program rather than printing a summary. getDefaultConfig returns a copy of defaults; scanImages performs discovery separately. processImages is the lower-level function accepting a ready configuration, used by the CLI.

## 3. Configuration

Settings define quality, conversions, output structure, and concurrency. Precedence: defaults → JSON → call options. Thus workers: 2 in the API overrides workers: 4 in JSON. Defaults in src/config/defaults.ts include JPEG quality 80, disabled conversions, preserved directory structure, and one worker.

src/config/config-manager.ts recursively merges nested JSON settings, then applies call options. The quality option changes JPEG quality; WebP and AVIF are enabled separately.

TypeScript types describe object shape but do not validate external JSON at runtime. src/config/schema.ts uses Zod: for example, quality must be an integer from 1 to 100, PNG compressionLevel from 1 to 9, and workers from 1 to 16. Processor also validates configuration in its constructor. The helper loadJsonConfig warns and returns an empty object on read failure; the main loadConfig reads JSON directly when configPath is supplied, so an error may reject the call.

## 4. Processor — Processing Coordinator

The class in src/processor/processor.ts connects path checks, discovery, encoding, and writing. Configuration is validated at construction. process resolves paths, checks that input is a file or directory, and rejects output equal to the input root to protect originals.

A file creates one job; a directory invokes scanAllFiles with the configured recursion setting (true by default), so supported images and other files are both discovered. Image jobs optimize or convert supported images; file jobs copy other files unchanged. Output paths are precomputed. preserveStructure retains subdirectories for both job types; suffix is inserted before image extensions. WebP/AVIF conversions are planned for JPEG/PNG/GIF. Output-name conflicts are detected in advance; Windows comparisons are case-insensitive.

A worker is an async function, not a separate OS process. Workers take jobs from a shared queue using index next; the count is capped by the smaller of job count and config.workers. Promise.all waits for completion, and results retain their original indices. A file error is stored in its result and sent to errorCallback while other jobs continue. progressCallback reports intermediate progress. process returns results; getStats aggregates them.

## 5. Lifecycle of One Image

processFile maps the extension to a format, reads the file into a Buffer, and calls inspectImage. sharp reads metadata and verifies that contents match the extension; a mismatch is an error. AVIF also receives an AV1 compression check.

The code checks page count (possible animation), ICC profile, orientation, and metadata-preservation settings. If properties could be lost, the original bytes are copied and a warning is added. In the current code removeMetadata affects the JPEG/PNG/GIF branch, with no equivalent separate branch for WebP/AVIF/SVG.

If optimization is allowed, encodeImage runs in none mode (the original format). The smaller of the original and encoded buffers is selected; if encoding made the file larger, the original is written. dryRun skips encoding and writing and sets status to skipped. Otherwise, the primary output is written first, followed by enabled conversions.

src/optimizers/psimage-engine.ts puts the Buffer in Vinyl, passes it through Readable and pipeline into psimage’s object-mode Transform, then extracts the Buffer. An empty result is an error. Codec options include JPEG quality/progressive/chroma sampling, PNG compression/interlacing, GIF optimization, SVG SVGO, and WebP/AVIF quality.

## 6. Discovery, Naming, and Safe Writing

src/file-scanner/file-scanner.ts provides scanFiles for image-only discovery and scanAllFiles for directory processing. scanAllFiles includes files with any extension and respects recursive (true by default); inspectImage verifies supported image content later. Recursive discovery uses synchronous readdirSync/statSync, so a very large tree can block the event loop. Directory errors are logged and scanning continues.

Output paths are relative to the input root. preserveStructure retains directories; otherwise files go directly into the output folder. The suffix is inserted before the extension.

writeNewFile creates directories, checks symbolic links, and uses the wx flag: an existing file is not overwritten. If an existing file is byte-identical, a repeated run is safe; a different file causes an error suggesting another output directory or suffix.

JPEG, PNG, GIF, SVG, WebP, and AVIF are recognized as images. Additional WebP/AVIF copies are planned only for JPEG/PNG/GIF. Animation is copied to preserve frames. Files with other extensions are copied unchanged. These are limitations of the current implementation.

## 7. Results and Public API

ImageOptimizationResult contains paths, sizes, reduction percentage, format, duration, status (success/error/skipped), and optional error, warnings, and conversions. The caller can build its own report from this array.

progressCallback reports intermediate current/total/percentage/filename/status; errorCallback receives the error and path. Callbacks are events during processing, while the returned Promise array is the final state of all files.

Processor.getStats calculates status counts, sizes of successful files, savings, average percentage, duration, and filesPerSecond. src/utils/logger.ts supports DEBUG/INFO/WARN/ERROR; verbose enables DEBUG and timestamps.

src/index.ts exports optimizeImages, getDefaultConfig, scanImages, Processor, processImagesLow, loadConfig, scanFiles, logger, and types. package.json defines public entry points. tsdown builds ESM and .d.mts declarations.

## 8. Practical Reading Path

For a new task, start with package.json (entry points, scripts, Node.js), then src/index.ts (public contract), src/config/ (settings), src/processor/processor.ts (processing flow), the scanner, and optimizer. Changes to public types may affect compatibility.

A new CLI flag starts in src/cli.ts and must flow into configuration; queue and path rules belong in Processor; encoding belongs in the optimizer; parameter checks belong in the Zod schema. A new public option usually requires coordinated API/CLI, type, configuration, documentation, and test updates.

package.json defines pnpm type-check, pnpm lint, pnpm fmt:check, pnpm test, and pnpm build. Start with the narrowest relevant check, then broaden. Overall model: interface → settings → Processor → discovery and validation → optimizer/copy → safe write → results and events.

---

## License

MIT © 2026 pasmurno by [llcawc](https://github.com/llcawc). Made with ❤️ for beautiful architecture.
