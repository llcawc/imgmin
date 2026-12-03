/**
 * Configuration type definitions
 */

export interface JPGOptions {
  quality: number
  progressive: boolean
  removeMetadata: boolean
  chromaSubsampling?: '4:4:4' | '4:2:2' | '4:2:0'
}

/** @alias JPGOptions */
export type JpgOptions = JPGOptions

export interface PNGOptions {
  compressionLevel: number
  progressive: boolean
  removeMetadata: boolean
}

/** @alias PNGOptions */
export type PngOptions = PNGOptions

export interface GIFOptions {
  optimizationLevel: number
  removeMetadata: boolean
}

/** @alias GIFOptions */
export type GifOptions = GIFOptions

export interface SVGOptions {
  minify: boolean
}

/** @alias SVGOptions */
export type SvgOptions = SVGOptions

export interface WebpOptions {
  quality: number
  lossless?: boolean
  nearLossless?: boolean
  removeMetadata?: boolean
}

export interface AvifOptions {
  quality: number
  lossless?: boolean
  speed?: number
  removeMetadata?: boolean
}

export interface ConvertOptions {
  enabled: boolean
  quality: number
}

export interface OutputOptions {
  preserveStructure: boolean
  suffix: string
}

export interface ImageFormatConfig {
  jpg: JPGOptions
  png: PNGOptions
  gif: GIFOptions
  svg: SVGOptions
}

export interface ConvertToConfig {
  webp: ConvertOptions
  avif: ConvertOptions
}

export interface ImgminConfig {
  formats: ImageFormatConfig
  convertTo: ConvertToConfig
  output: OutputOptions
  workers?: number
  verbose?: boolean
  recursive?: boolean
  dryRun?: boolean
}

/** @alias ImgminConfig */
export type ImageminConfig = ImgminConfig

export type ConfigSource = 'cli' | 'json' | 'defaults'
