# imgmin behavior specification

- Accept a supported image file or directory and a separate destination directory. Scan recursively by default, excluding the destination if nested under the input.
- Preserve relative paths by default. Reject conflicting output names and different existing files; accept byte-identical outputs. Do not overwrite source images.
- Optimize JPEG, PNG, static GIF and SVG via psimage. Only keep the primary encoded bytes when smaller. Preserve images with animation, ICC profiles, non-default orientation or requested metadata according to the [format policy](./README.md#formats-and-limits).
- Optionally generate WebP and AVIF copies of eligible raster inputs, from the original rather than the optimized result. No SVG rasterization or animated conversion.
- A dry run inspects and plans without encoding or writing. A batch can continue after per-file errors; the CLI reports failures with a nonzero exit code.
- Configuration precedence is explicit options, JSON, then built-in defaults. The [API reference](./API.md) describes the public result contract; the [architecture notes](./ARCHITECTURE.md) describe implementation boundaries.
