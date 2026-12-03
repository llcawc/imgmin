import type { ConversionResult } from './result.ts'

/**
 * imgmin - Type definitions
 */

export interface ImageOptimizationResult {
  inputPath: string
  outputPath: string
  inputSize: number
  outputSize: number
  ratio: number
  format: string
  time: number
  status: 'success' | 'error' | 'skipped'
  error?: string
  conversions?: ConversionResult[]
  warnings?: string[]
}

export interface ImageProcessingOptions {
  configPath?: string
  quality?: number
  removeMetadata?: boolean
  convertWebp?: boolean
  convertAvif?: boolean
  workers?: number
  verbose?: boolean
  recursive?: boolean
  dryRun?: boolean
}

export interface CliOptions extends ImageProcessingOptions {
  input?: string
  output?: string
  config?: string
}

// Re-export config types
export * from './config.ts'
export * from './result.ts'
export * from './optimizer.ts'
