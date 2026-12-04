# imgmin

Command-line tool and Node.js API for optimizing images. imgmin manages files and configuration; [psimage](https://github.com/llcawc/psimage) handles encoding. Gulp is not required.

## Run from this repository

Use Node.js 22.18+ on the 22.x line, 24.11+ on 24.x, or 26+, and pnpm.

```sh
pnpm install
pnpm build
node bin/imgmin.js --help
node bin/imgmin.js ./images ./optimized
node bin/imgmin.js ./images/wmap.jpg ./optimized --convert webp
```

pnpm must allow the native encoder install scripts (gifsicle-neo, mozjpeg-neo, optipng-neo). The repository already allows them in its workspace configuration. If installing the packed package via pnpm in another project, allow these builds there as needed. When there is no compatible prebuilt binary, the dependency may need a native toolchain.

## CLI

Pass a file or directory and a separate destination directory, either as positionals or with `-i` and `-o`.

| Option                               | Behavior                                                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `-q, --quality 1..100`               | JPEG quality, default 80. Does not change WebP/AVIF quality.                                                                          |
| `--convert webp` or `--convert avif` | Add a converted copy. To get both, use `--convert-webp --convert-avif`.                                                               |
| `-c, --config PATH`                  | Read JSON settings. Explicit options override JSON; JSON overrides defaults.                                                          |
| `--no-recursive`                     | Scan only the input directory itself.                                                                                                 |
| `--workers 1..16`                    | Concurrent input files; default 1.                                                                                                    |
| `--dry-run`                          | Inspect inputs and plan paths without encoding, creating directories, or writing files. Does not test whether existing outputs match. |
| `--no-remove-metadata`               | Copy raster originals rather than risk losing metadata in the encoders.                                                               |
| `-v, --verbose`                      | List individual results and converted paths.                                                                                          |

Subdirectory structure is preserved by default. A nested output directory is excluded from scanning. Originals and different existing outputs are never intentionally overwritten. An already existing byte-identical output is accepted; conflicting names or data are reported. A batch continues after a file error and the CLI returns exit code 1 if any file failed (or arguments/setup failed); help, an empty batch and a successful dry run return 0. The size summary compares primary files only.

## Formats and limits

- JPEG is recompressed with MozJPEG (lossy). PNG uses OptiPNG (lossless pixel optimization); static GIF uses Gifsicle. SVG stays vector and is minified with SVGO. If optimization is not smaller, imgmin keeps the original bytes.
- WebP/AVIF copies are lossy and generated from the original pixels of eligible JPEG, PNG and static GIF files. SVG is not rasterized. Existing WebP/AVIF inputs are copied without re-encoding.
- Animated raster files and files with ICC profiles or non-default EXIF orientation are copied unchanged and not converted; the CLI reports why. Encoders may otherwise discard metadata by default; see the option above if metadata must be preserved. SVG minification can change markup and is not a sanitizer for untrusted SVG.
- Extension and image header must agree; unreadable or malformed inputs that the inspector/encoder rejects are reported per file. Dry runs inspect headers but cannot certify successful decoding/encoding.

See the [API reference](./docs/API.en.md), [example JSON](./examples/config-example.json), [architecture](./docs/ARCHITECTURE.en.md) and [contribution guide](./docs/CONTRIBUTING.en.md). [Russian README](./README.ru.md).

---

## License

MIT © 2026 pasmurno by [llcawc](https://github.com/llcawc). Made with ❤️ for beautiful architecture.
