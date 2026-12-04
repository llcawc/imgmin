import type { ImgminConfig } from '../types/config.ts'
import type { ImageOptimizationResult } from '../types/index.ts'
import type { ErrorCallback, ProgressCallback, ProcessingStats } from './types.ts'

import { copyFile, lstat, mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { validateConfig } from '../config/schema.ts'
import { scanAllFiles, type ScannedFile } from '../file-scanner/file-scanner.ts'
import { encodeImage, inspectImage, type InputFormat } from '../optimizers/psimage-engine.ts'

const formats = new Map<string, InputFormat>([
  ['.jpg', 'jpg'],
  ['.jpeg', 'jpg'],
  ['.png', 'png'],
  ['.gif', 'gif'],
  ['.svg', 'svg'],
  ['.webp', 'webp'],
  ['.avif', 'avif'],
])

function isImageFile(extension: string): boolean {
  return formats.has(extension.toLowerCase())
}

function reduction(input: number, output: number): number {
  return input ? Math.round((1 - output / input) * 10000) / 100 : 0
}

async function resolveDestination(destination: string): Promise<string> {
  try {
    return await realpath(destination)
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
      throw error
    }
    const parent = path.dirname(destination)
    if (parent === destination) {
      throw error
    }
    return path.join(await resolveDestination(parent), path.basename(destination))
  }
}

async function writeNewFile(output: string, contents: Buffer): Promise<void> {
  const directory = path.dirname(output)
  // Do not traverse links introduced inside the output tree.
  if (path.relative(directory, await resolveDestination(directory)) !== '') {
    throw new Error('Output directory resolves through a symbolic link')
  }
  await mkdir(directory, { recursive: true })
  const written = await writeFile(output, contents, { flag: 'wx' }).then(
    () => true,
    (error: unknown) => {
      if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
        return false
      }
      throw error
    },
  )
  if (!written) {
    // Repeated runs with identical output are safe; a different file is a conflict.
    const existing = await lstat(output)
    if (!existing.isFile() || existing.size !== contents.length || !(await readFile(output)).equals(contents)) {
      throw new Error('Output already exists; use a different output directory or suffix')
    }
  }
}

async function copyNewFile(output: string, source: string): Promise<void> {
  const directory = path.dirname(output)
  // Do not traverse links introduced inside the output tree.
  if (path.relative(directory, await resolveDestination(directory)) !== '') {
    throw new Error('Output directory resolves through a symbolic link')
  }
  await mkdir(directory, { recursive: true })
  const written = await copyFile(source, output, 0x0001).then(
    () => true,
    (error: unknown) => {
      if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
        return false
      }
      throw error
    },
  )
  if (!written) {
    // Repeated runs with identical output are safe; a different file is a conflict.
    const existing = await lstat(output)
    const sourceStats = await stat(source)
    if (!existing.isFile() || existing.size !== sourceStats.size || existing.mtimeMs !== sourceStats.mtimeMs) {
      throw new Error('Output already exists; use a different output directory')
    }
  }
}

export class Processor {
  private readonly config: ImgminConfig
  private results: ImageOptimizationResult[] = []
  private processingTime = 0

  constructor(
    private readonly inputDir: string,
    private readonly outputDir: string,
    config: ImgminConfig,
    private readonly progressCallback?: ProgressCallback,
    private readonly errorCallback?: ErrorCallback,
  ) {
    this.config = validateConfig(config)
  }

  async process(): Promise<ImageOptimizationResult[]> {
    const started = Date.now()
    const input = await realpath(this.inputDir)
    const output = await resolveDestination(path.resolve(this.outputDir))
    const inputStats = await stat(input)
    if (!inputStats.isDirectory() && !inputStats.isFile()) {
      throw new Error('Input must be an image or directory')
    }
    const inputRoot = inputStats.isDirectory() ? input : path.dirname(input)
    if (path.relative(inputRoot, output) === '') {
      throw new Error('Choose a different output directory to protect the originals')
    }

    const extension = path.extname(input).toLowerCase()
    if (inputStats.isFile() && !formats.has(extension)) {
      throw new Error('Unsupported input extension')
    }

    // Получаем все файлы (для обработки и копирования)
    const allFiles = inputStats.isDirectory()
      ? scanAllFiles(input, {
          recursive: this.config.recursive ?? true,
          excludeDirectory: output,
        })
      : [{ path: input, filename: path.basename(input), extension, size: inputStats.size }]

    // Разделяем на изображения и остальные файлы
    const imageFiles = allFiles.filter((file) => isImageFile(file.extension))
    const otherFiles = allFiles.filter((file) => !isImageFile(file.extension))

    const results: ImageOptimizationResult[] = []
    const reserved = new Set<string>()

    // Создаём задачи для изображений
    const imageJobs = imageFiles.map((file) => {
      const relative = this.config.output.preserveStructure ? path.relative(inputRoot, file.path) : file.filename
      const name = path.parse(relative)
      const primary = path.join(output, name.dir, name.name + this.config.output.suffix + name.ext)
      const targets = [primary]
      if (['.jpg', '.jpeg', '.png', '.gif'].includes(file.extension)) {
        for (const format of ['webp', 'avif'] as const) {
          if (this.config.convertTo[format].enabled) {
            const converted = path.join(output, name.dir, name.name + this.config.output.suffix + '.' + format)
            targets.push(converted)
          }
        }
      }
      const keys = targets.map((target) => (process.platform === 'win32' ? target.toLowerCase() : target))
      const conflict = keys.some((key) => reserved.has(key))
      keys.forEach((key) => reserved.add(key))
      return { file, primary, targets, conflict, type: 'image' as const }
    })

    // Создаём задачи для остальных файлов
    const otherJobs = otherFiles.map((file) => {
      const relative = this.config.output.preserveStructure ? path.relative(inputRoot, file.path) : file.filename
      const outputPath = path.join(output, relative)
      const key = process.platform === 'win32' ? outputPath.toLowerCase() : outputPath
      const conflict = reserved.has(key)
      reserved.add(key)
      return { file, outputPath, conflict, type: 'file' as const }
    })

    const jobs = [...imageJobs, ...otherJobs]

    let next = 0
    let completed = 0
    const worker = async () => {
      while (next < jobs.length) {
        const index = next++
        const job = jobs[index]!
        const fileStarted = Date.now()

        if (job.type === 'image') {
          const { file, primary, targets, conflict } = job
          const result: ImageOptimizationResult = {
            inputPath: file.path,
            outputPath: primary,
            inputSize: file.size,
            outputSize: 0,
            ratio: 0,
            format: file.extension.slice(1),
            time: 0,
            status: 'error',
          }
          try {
            if (conflict) {
              throw new Error('Conflicting output name; use separate directories or rename the inputs')
            }
            await this.processFile(file, targets, result)
          } catch (error) {
            const failure = error instanceof Error ? error : new Error(String(error))
            result.status = 'error'
            result.error = failure.message
            this.errorCallback?.(failure, file.path)
          }
          result.time = Date.now() - fileStarted
          results[index] = result
        } else {
          // Копируем остальные файлы
          const { file, outputPath, conflict } = job
          const result: ImageOptimizationResult = {
            inputPath: file.path,
            outputPath,
            inputSize: file.size,
            outputSize: file.size,
            ratio: 0,
            format: file.extension.slice(1),
            time: 0,
            status: 'error',
          }
          try {
            if (conflict) {
              throw new Error('Conflicting output name; use separate directories')
            }
            if (!this.config.dryRun) {
              await copyNewFile(outputPath, file.path)
            }
            result.status = 'success'
          } catch (error) {
            const failure = error instanceof Error ? error : new Error(String(error))
            result.status = 'error'
            result.error = failure.message
            this.errorCallback?.(failure, file.path)
          }
          result.time = Date.now() - fileStarted
          results[index] = result
        }

        completed++
        this.progressCallback?.({
          current: completed,
          total: jobs.length,
          percentage: Math.round((completed / jobs.length) * 100),
          currentFile: job.file.filename,
          status: 'processing',
        })
      }
    }
    await Promise.all(Array.from({ length: Math.min(jobs.length, this.config.workers ?? 1) }, worker))
    this.progressCallback?.({ current: jobs.length, total: jobs.length, percentage: 100, status: 'completed' })
    this.processingTime = Date.now() - started
    this.results = results
    return results
  }

  private async processFile(file: ScannedFile, targets: string[], result: ImageOptimizationResult) {
    const format = formats.get(file.extension)
    if (!format) {
      throw new Error('Unsupported image format')
    }
    const input = await readFile(file.path)
    const metadata = await inspectImage(input, format)
    const animated = (metadata.pages ?? 1) > 1
    const colorOrOrientation = Boolean(metadata.icc || (metadata.orientation && metadata.orientation !== 1))
    const formatConfig =
      format === 'jpg' || format === 'png' || format === 'gif' ? this.config.formats[format] : undefined
    const preserveMetadata = formatConfig?.removeMetadata === false
    const copy = animated || colorOrOrientation || preserveMetadata
    const optimize = !copy && (formatConfig || (format === 'svg' && this.config.formats.svg.minify))
    const encoded = optimize && !this.config.dryRun ? await encodeImage(input, file.path, this.config, 'none') : input
    const contents = encoded.length < input.length ? encoded : input
    const warnings: string[] = []
    if (copy) {
      warnings.push('Original copied to preserve animation, orientation, color profile or requested metadata')
    }
    result.warnings = warnings
    if (this.config.dryRun) {
      result.status = 'skipped'
      result.outputSize = input.length
      return
    }
    await writeNewFile(result.outputPath, contents)
    result.outputSize = contents.length
    result.ratio = reduction(input.length, contents.length)
    if (!copy) {
      for (const target of targets.slice(1)) {
        const conversion = path.extname(target) === '.webp' ? 'webp' : 'avif'
        const start = Date.now()
        const converted = await encodeImage(input, file.path, this.config, conversion)
        await inspectImage(converted, conversion)
        await writeNewFile(target, converted)
        result.conversions ??= []
        result.conversions.push({
          format: conversion,
          outputPath: target,
          outputSize: converted.length,
          ratio: reduction(input.length, converted.length),
          time: Date.now() - start,
        })
      }
    }
    result.status = 'success'
  }

  getResults(): ImageOptimizationResult[] {
    return this.results
  }

  getStats(): ProcessingStats {
    const successCount = this.results.filter((result) => result.status === 'success').length
    const errorCount = this.results.filter((result) => result.status === 'error').length
    const success = this.results.filter((result) => result.status === 'success')
    const totalInputSize = success.reduce((sum, result) => sum + result.inputSize, 0)
    const totalOutputSize = success.reduce((sum, result) => sum + result.outputSize, 0)
    return {
      totalFiles: this.results.length,
      processedFiles: this.results.length,
      successCount,
      errorCount,
      skippedCount: this.results.length - successCount - errorCount,
      totalInputSize,
      totalOutputSize,
      totalReduction: totalInputSize - totalOutputSize,
      averageRatio: reduction(totalInputSize, totalOutputSize),
      processingTime: this.processingTime,
      filesPerSecond: this.processingTime ? Math.round((this.results.length * 1000) / this.processingTime) : 0,
    }
  }
}

export async function processImages(
  inputDir: string,
  outputDir: string,
  config: ImgminConfig,
  progressCallback?: ProgressCallback,
  errorCallback?: ErrorCallback,
): Promise<ImageOptimizationResult[]> {
  return new Processor(inputDir, outputDir, config, progressCallback, errorCallback).process()
}

export default Processor
