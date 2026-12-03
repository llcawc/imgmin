/**
 * Configuration type definitions
 */
interface JPGOptions {
  quality: number;
  progressive: boolean;
  removeMetadata: boolean;
  chromaSubsampling?: '4:4:4' | '4:2:2' | '4:2:0';
}
/** @alias JPGOptions */
type JpgOptions = JPGOptions;
interface PNGOptions {
  compressionLevel: number;
  progressive: boolean;
  removeMetadata: boolean;
}
/** @alias PNGOptions */
type PngOptions = PNGOptions;
interface GIFOptions {
  optimizationLevel: number;
  removeMetadata: boolean;
}
/** @alias GIFOptions */
type GifOptions = GIFOptions;
interface SVGOptions {
  minify: boolean;
}
/** @alias SVGOptions */
type SvgOptions = SVGOptions;
interface WebpOptions {
  quality: number;
  lossless?: boolean;
  nearLossless?: boolean;
  removeMetadata?: boolean;
}
interface AvifOptions {
  quality: number;
  lossless?: boolean;
  speed?: number;
  removeMetadata?: boolean;
}
interface ConvertOptions {
  enabled: boolean;
  quality: number;
}
interface OutputOptions {
  preserveStructure: boolean;
  suffix: string;
}
interface ImageFormatConfig {
  jpg: JPGOptions;
  png: PNGOptions;
  gif: GIFOptions;
  svg: SVGOptions;
}
interface ConvertToConfig {
  webp: ConvertOptions;
  avif: ConvertOptions;
}
interface ImgminConfig {
  formats: ImageFormatConfig;
  convertTo: ConvertToConfig;
  output: OutputOptions;
  workers?: number;
  verbose?: boolean;
  recursive?: boolean;
  dryRun?: boolean;
}
/** @alias ImgminConfig */
type ImageminConfig = ImgminConfig;
/**
 * Processor types and interfaces
 */
interface ProcessorOptions {
  recursive?: boolean;
  workers?: number;
  verbose?: boolean;
  dryRun?: boolean;
}
interface ProcessingStats {
  totalFiles: number;
  processedFiles: number;
  successCount: number;
  errorCount: number;
  skippedCount: number;
  totalInputSize: number;
  totalOutputSize: number;
  totalReduction: number;
  averageRatio: number;
  processingTime: number;
  filesPerSecond: number;
}
interface ProcessingProgress {
  current: number;
  total: number;
  percentage: number;
  currentFile?: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
}
interface ProcessorConfig {
  inputDir: string;
  outputDir: string;
  options: ProcessorOptions;
  configPath?: string;
}
type ProgressCallback = (progress: ProcessingProgress) => void;
type ErrorCallback = (error: Error, file?: string) => void;
/**
 * Result type definitions
 */
interface ProcessResult {
  inputPath: string;
  outputPath: string;
  inputSize: number;
  outputSize: number;
  ratio: number;
  format: string;
  time: number;
  status: 'success' | 'error' | 'skipped';
  error?: string;
}
interface ConversionResult {
  format: 'webp' | 'avif';
  outputPath: string;
  outputSize: number;
  ratio: number;
  time: number;
}
/** @alias ProcessResult */
type OptimizationResult = ProcessResult;
/**
 * imgmin - Type definitions
 */
interface ImageOptimizationResult {
  inputPath: string;
  outputPath: string;
  inputSize: number;
  outputSize: number;
  ratio: number;
  format: string;
  time: number;
  status: 'success' | 'error' | 'skipped';
  error?: string;
  conversions?: ConversionResult[];
  warnings?: string[];
}
interface ImageProcessingOptions {
  configPath?: string;
  quality?: number;
  removeMetadata?: boolean;
  convertWebp?: boolean;
  convertAvif?: boolean;
  workers?: number;
  verbose?: boolean;
  recursive?: boolean;
  dryRun?: boolean;
}
interface CliOptions extends ImageProcessingOptions {
  input?: string;
  output?: string;
  config?: string;
}
declare class Processor {
  private readonly inputDir;
  private readonly outputDir;
  private readonly progressCallback?;
  private readonly errorCallback?;
  private readonly config;
  private results;
  private processingTime;
  constructor(inputDir: string, outputDir: string, config: ImgminConfig, progressCallback?: ProgressCallback | undefined, errorCallback?: ErrorCallback | undefined);
  process(): Promise<ImageOptimizationResult[]>;
  private processFile;
  getResults(): ImageOptimizationResult[];
  getStats(): ProcessingStats;
}
declare function processImages(inputDir: string, outputDir: string, config: ImgminConfig, progressCallback?: ProgressCallback, errorCallback?: ErrorCallback): Promise<ImageOptimizationResult[]>;
export { JpgOptions as _, ImageProcessingOptions as a, WebpOptions as b, ProcessingProgress as c, ProcessorOptions as d, ProgressCallback as f, ImgminConfig as g, ImageminConfig as h, ImageOptimizationResult as i, ProcessingStats as l, GifOptions as m, processImages as n, OptimizationResult as o, AvifOptions as p, CliOptions as r, ErrorCallback as s, Processor as t, ProcessorConfig as u, PngOptions as v, SvgOptions as y };
//# sourceMappingURL=processor-DONOnDZL.d.mts.map