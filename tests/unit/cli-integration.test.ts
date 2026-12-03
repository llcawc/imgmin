import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { cli } from '../../src/cli.ts'
import logger from '../../src/utils/logger.ts'

let root: string
let input: string
let output: string

beforeEach(() => {
  root = mkdtempSync(path.resolve('tests/cli-'))
  input = path.join(root, 'input')
  output = path.join(root, 'output')
  mkdirSync(path.join(input, 'nested'), { recursive: true })
  writeFileSync(
    path.join(input, 'nested', 'icon.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2"/></svg>',
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(root, { recursive: true, force: true })
})

describe('CLI integration', () => {
  it('handles help and version without requiring input', async () => {
    expect(await cli(['--help'])).toBe(0)
    expect(await cli(['--version'])).toBe(0)
  })

  it.each([{ args: [] }, { args: ['--unknown'] }, { args: ['-i', 'input'] }])(
    'rejects invalid arguments $args',
    async ({ args }) => {
      expect(await cli(args)).toBe(1)
    },
  )

  it('accepts short options, preserves subdirectories and reports results', async () => {
    const info = vi.spyOn(logger, 'info')
    expect(await cli(['-i', input, '-o', output, '-v', '-q', '80'])).toBe(0)
    expect(existsSync(path.join(output, 'nested', 'icon.svg'))).toBe(true)
    expect(info).toHaveBeenCalledWith(expect.stringContaining('Optimization Summary: 1 processed'))
    expect(info).toHaveBeenCalledWith(expect.stringContaining('success:'))
    expect(info).toHaveBeenCalledWith(expect.stringContaining(' B'))
  })

  it('accepts positional paths and does not create the destination in dry-run mode', async () => {
    const warn = vi.spyOn(logger, 'warn')
    expect(await cli([input, output, '--dry-run'])).toBe(0)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Dry-run'))
    expect(existsSync(output)).toBe(false)
  })

  it('honors JSON options not explicitly overridden by CLI', async () => {
    const config = path.join(root, 'config.json')
    writeFileSync(config, JSON.stringify({ recursive: false, output: { suffix: '-min' } }))
    expect(await cli([input, output, '-c', config])).toBe(0)
    expect(existsSync(output)).toBe(false)
    expect(await cli([input, output, '-c', config, '--recursive'])).toBe(0)
    expect(existsSync(path.join(output, 'nested', 'icon-min.svg'))).toBe(true)
  })

  it('returns failure for invalid quality and missing input', async () => {
    expect(await cli([input, output, '-q', '0'])).toBe(1)
    expect(await cli([path.join(root, 'missing'), output])).toBe(1)
  })

  it('reports partial failures and protects different existing outputs', async () => {
    mkdirSync(output)
    writeFileSync(path.join(input, 'ok.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>')
    writeFileSync(path.join(input, 'bad.png'), 'not a PNG')
    const conflict = path.join(output, 'ok.svg')
    writeFileSync(conflict, 'existing output')
    expect(await cli([input, output, '--workers', '2'])).toBe(1)
    expect(readFileSync(conflict, 'utf8')).toBe('existing output')
    expect(existsSync(path.join(output, 'nested', 'icon.svg'))).toBe(true)
    expect(existsSync(path.join(output, 'bad.png'))).toBe(false)
  })
})
