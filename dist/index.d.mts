/**
 * imgmin - Image optimization API
 * Main entry point for programmatic usage (TypeScript)
 */
import { _ as JpgOptions, a as ImageProcessingOptions, b as WebpOptions, c as ProcessingProgress, d as ProcessorOptions, g as ImgminConfig, h as ImageminConfig, i as ImageOptimizationResult, l as ProcessingStats, m as GifOptions, n as processImages, o as OptimizationResult, p as AvifOptions, r as CliOptions, s as ErrorCallback, t as Processor, v as PngOptions, y as SvgOptions } from "./processor-DONOnDZL.mjs";
/**
 * File Scanner - рекурсивный поиск изображений в директориях
 */
interface ScanOptions {
  recursive?: boolean;
  extensions?: string[];
  excludeDirectory?: string;
}
interface ScannedFile {
  path: string;
  filename: string;
  extension: string;
  size: number;
}
/**
 * Основная функция сканирования файлов
 */
export declare function scanFiles(inputDir: string, options?: ScanOptions): ScannedFile[];
/**
 * Logger module - структурированное логирование (TypeScript)
 */
interface LoggerInterface {
  debug(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  setLevel(level: string | number): void;
  setVerbose(verbose: boolean): void;
}
declare const logger: LoggerInterface;
/**
 * Type definitions for optimizers
 */
interface OptimizeResult {
  buffer: Buffer;
  format: string;
  size: number;
  originalSize: number;
  ratio: number;
  metadata: Record<string, unknown>;
}
interface OptimizerOptions {
  quality?: number;
  removeMetadata?: boolean;
  progressive?: boolean;
}
interface OptimizeStats {
  originalSize: number;
  optimizedSize: number;
  ratio: number;
  saved: number;
  format: string;
}
export declare function loadConfig(options?: {
  cliOptions?: ImageProcessingOptions;
  configPath?: string;
  verbose?: boolean;
}): ImgminConfig;
/**
 * Main API function to optimize images in a directory
 * @param inputDir - Input directory path
 * @param outputDir - Output directory path
 * @param options - Configuration options
 * @param onProgress - Optional progress callback
 * @param onError - Optional error callback
 * @returns Array of processing results
 *
 * @example
 * ```typescript
 * import { optimizeImages } from '@pasmurno/imgmin'
 *
 * const results = await optimizeImages('./images', './optimized', {
 *   quality: 80,
 *   verbose: true
 * })
 * ```
 */
export declare function optimizeImages(inputDir: string, outputDir: string, options?: ImageProcessingOptions & {
  config?: string;
}, onProgress?: (progress: ProcessingProgress) => void, onError?: ErrorCallback): Promise<ImageOptimizationResult[]>;
/**
 * Get default configuration
 * @returns Default configuration object
 *
 * @example
 * ```typescript
 * import { getDefaultConfig } from '@pasmurno/imgmin'
 *
 * const config = getDefaultConfig()
 * ```
 */
export declare function getDefaultConfig(): ImgminConfig;
/**
 * Scan directory for image files
 * @param directory - Directory path
 * @param recursive - Scan recursively
 * @returns Array of scanned files
 */
export declare function scanImages(directory: string, recursive?: boolean): Promise<ScannedFile[]>;
declare const _default: {
  optimizeImages: typeof optimizeImages;
  getDefaultConfig: typeof getDefaultConfig;
  scanImages: typeof scanImages;
  logger: LoggerInterface;
};
export { type AvifOptions, type CliOptions, type GifOptions, type ImageOptimizationResult, type ImageProcessingOptions, type ImageminConfig, type JpgOptions, type OptimizationResult, type OptimizeResult, type OptimizeStats, type OptimizerOptions, type PngOptions, type ProcessingProgress, type ProcessingStats, Processor, type ProcessorOptions, type SvgOptions, type WebpOptions, _default as default, logger, processImages as processImagesLow };
//# sourceMappingURL=index.d.mts.map