import type { ImgminConfig } from '../types/config.ts'
import type { ImageProcessingOptions } from '../types/index.ts'

import { readFileSync } from 'node:fs'

import logger from '../utils/logger.ts'
import { getAllDefaults, getFormatDefaults } from './defaults.ts'
import { validateConfig } from './schema.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readConfig(path: string): Record<string, unknown> {
  const json: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (!isRecord(json)) {
    throw new Error('Expected a JSON configuration object')
  }
  return json
}

export function loadJsonConfig(configPath?: string): Partial<ImgminConfig> {
  if (!configPath) {
    return {}
  }
  try {
    return readConfig(configPath)
  } catch (error) {
    logger.warn(`Could not load config: ${String(error)}`)
    return {}
  }
}

function merge(defaults: Record<string, unknown>, overrides: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => {
      if (!Object.prototype.hasOwnProperty.call(overrides, key)) {
        return [key, value]
      }
      const override = overrides[key]
      return [key, isRecord(value) && isRecord(override) ? merge(value, override) : override]
    }),
  )
}

function applyOverrides(config: ImgminConfig, options: ImageProcessingOptions): ImgminConfig {
  if (options.quality !== undefined) {
    config.formats.jpg.quality = options.quality
  }
  if (options.removeMetadata !== undefined) {
    for (const format of [config.formats.jpg, config.formats.png, config.formats.gif]) {
      format.removeMetadata = options.removeMetadata
    }
  }
  config.convertTo.webp.enabled = options.convertWebp ?? config.convertTo.webp.enabled
  config.convertTo.avif.enabled = options.convertAvif ?? config.convertTo.avif.enabled
  config.workers = options.workers ?? config.workers
  config.verbose = options.verbose ?? config.verbose
  if (options.recursive !== undefined) {
    config.recursive = options.recursive
  }
  if (options.dryRun !== undefined) {
    config.dryRun = options.dryRun
  }
  return config
}

export function cliOptionsToConfig(options: ImageProcessingOptions): Partial<ImgminConfig> {
  return applyOverrides(getAllDefaults(), options)
}

export function loadConfig(
  options: {
    cliOptions?: ImageProcessingOptions
    configPath?: string
    verbose?: boolean
  } = {},
): ImgminConfig {
  const defaults = getAllDefaults()
  const config = options.configPath
    ? validateConfig(merge({ ...defaults, recursive: undefined, dryRun: undefined }, readConfig(options.configPath)))
    : defaults
  return validateConfig(
    applyOverrides(config, { ...options.cliOptions, verbose: options.verbose ?? options.cliOptions?.verbose }),
  )
}

export function getFormatConfig<F extends keyof ImgminConfig['formats']>(
  config: ImgminConfig,
  format: F,
): ImgminConfig['formats'][F] {
  return config.formats[format] ?? getFormatDefaults(format)
}

export default { loadConfig, loadJsonConfig, cliOptionsToConfig, getFormatConfig }
