import yargs from 'yargs'

import { loadConfig } from './config/config-manager.ts'
import { processImages } from './processor/processor.ts'
import logger from './utils/logger.ts'

export async function cli(args: string[]): Promise<number> {
  try {
    const argv = yargs(args)
      .scriptName('imgmin')
      .usage('Usage: $0 <input> <output> [options]')
      .exitProcess(false)
      .strictOptions()
      .parserConfiguration({ 'parse-positional-numbers': false })
      .option('input', { alias: 'i', type: 'string', describe: 'Input image or directory' })
      .option('output', { alias: 'o', type: 'string', describe: 'Output directory' })
      .option('config', { alias: 'c', type: 'string', describe: 'JSON configuration file' })
      .option('quality', { alias: 'q', type: 'number', describe: 'JPEG quality (1–100)' })
      .option('remove-metadata', { type: 'boolean', describe: 'Allow encoders to discard metadata' })
      .option('convert', { choices: ['webp', 'avif'] as const, describe: 'Also create a converted copy' })
      .option('convert-webp', { type: 'boolean', describe: 'Also create WebP copies' })
      .option('convert-avif', { type: 'boolean', describe: 'Also create AVIF copies' })
      .option('recursive', { type: 'boolean', describe: 'Scan subdirectories (default: true)' })
      .option('workers', { type: 'number', describe: 'Concurrent files (1–16; default: 1)' })
      .option('verbose', { alias: 'v', type: 'boolean', describe: 'List individual results' })
      .option('dry-run', { type: 'boolean', describe: 'Inspect without encoding or writing files' })
      .help()
      .alias('help', 'h')
      .version()
      .alias('version', 'V')
      .fail((message, error) => {
        throw error ?? new Error(message)
      })
      .parseSync()

    if (argv.help || argv.version) {
      return 0
    }
    const positionals = [...argv._].map(String)
    const input = argv.input ?? positionals.shift()
    const output = argv.output ?? positionals.shift()
    if (!input || !output || positionals.length) {
      throw new Error('Specify an input and output directory; see --help')
    }

    const config = loadConfig({
      configPath: argv.config,
      cliOptions: {
        quality: argv.quality,
        removeMetadata: argv.removeMetadata,
        convertWebp: argv.convert === 'webp' ? true : argv.convertWebp,
        convertAvif: argv.convert === 'avif' ? true : argv.convertAvif,
        recursive: argv.recursive,
        dryRun: argv.dryRun,
        workers: argv.workers,
        verbose: argv.verbose,
      },
    })
    if (config.dryRun) {
      logger.warn('Dry-run: no files will be written')
    }
    const results = await processImages(input, output, config, undefined, (error, file) =>
      logger.error(file + ': ' + error.message),
    )

    const processed = results.filter((result) => result.status === 'success')
    const errors = results.filter((result) => result.status === 'error').length
    const inputSize = processed.reduce((sum, result) => sum + result.inputSize, 0)
    const outputSize = processed.reduce((sum, result) => sum + result.outputSize, 0)
    const conversions = processed.reduce((sum, result) => sum + (result.conversions?.length ?? 0), 0)
    for (const result of results) {
      if (config.verbose) {
        logger.info(result.status + ': ' + result.inputPath + ' → ' + result.outputPath)
        for (const conversion of result.conversions ?? []) {
          logger.info('  ' + conversion.outputPath)
        }
      }
      for (const warning of result.warnings ?? []) {
        logger.warn(result.inputPath + ': ' + warning)
      }
    }
    logger.info(
      'Optimization Summary: ' +
        processed.length +
        ' processed, ' +
        errors +
        ' errors, ' +
        (results.length - processed.length - errors) +
        ' skipped, ' +
        conversions +
        ' conversions',
    )
    logger.info('Primary images: ' + inputSize + ' B → ' + outputSize + ' B; saved ' + (inputSize - outputSize) + ' B')
    return errors ? 1 : 0
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error))
    return 1
  }
}

export default cli
