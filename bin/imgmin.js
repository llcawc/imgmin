#!/usr/bin/env node

import cli from '../dist/cli.mjs'

cli(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code
  })
  .catch((error) => {
    console.error('❌ Error:', error.message)
    process.exitCode = 1
  })
