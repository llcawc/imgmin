#!/usr/bin/env node

/**
 * imgmin CLI Entry Point (TypeScript)
 */

import cli from '../src/cli.ts'

cli(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code
  })
  .catch((error: Error) => {
    console.error('❌ Error:', error.message)
    process.exitCode = 1
  })
