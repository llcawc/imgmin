import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import sharp from 'sharp'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { optimizeImages } from '../../src/index.ts'

let root: string
beforeEach(async () => {
  root = await mkdtemp(path.resolve('tests/engine-'))
})
afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

it('optimizes real JPEG and produces decodable WebP and AVIF copies', async () => {
  const input = 'images/wmap.jpg'
  const original = await readFile(input)
  const [result] = await optimizeImages(input, root, { convertWebp: true, convertAvif: true })
  expect(result.status).toBe('success')
  expect(result.outputSize).toBeLessThan(original.length)
  expect(result.conversions?.map(({ format }) => format)).toEqual(['webp', 'avif'])
  for (const conversion of result.conversions ?? []) {
    const image = sharp(await readFile(conversion.outputPath))
    const metadata = await image.metadata()
    expect(metadata.format).toBe(conversion.format === 'webp' ? 'webp' : 'heif')
    if (conversion.format === 'avif') {
      expect(metadata.compression).toBe('av1')
    }
    expect((await image.raw().toBuffer()).length).toBeGreaterThan(0)
  }
  expect(await readFile(input)).toEqual(original)
})

it('copies an animated GIF byte for byte and does not emit static conversions', async () => {
  const input = path.join(root, 'animated.gif')
  const gif = Buffer.from(
    '47494638396101000100800000000000ffffff21ff0b4e45545343415045322e30030100000021f904000a0000002c000000000100010000020244010021f90400140000002c00000000010001000002024c01003b',
    'hex',
  )
  await writeFile(input, gif)
  expect((await sharp(gif).metadata()).pages).toBe(2)
  const [result] = await optimizeImages(input, path.join(root, 'output'), { convertWebp: true, convertAvif: true })
  expect(result.status).toBe('success')
  expect(result.warnings?.[0]).toContain('animation')
  expect(result.conversions).toBeUndefined()
  expect(await readFile(result.outputPath)).toEqual(gif)
})

it('reports mismatched image headers without writing a result', async () => {
  const input = path.join(root, 'not-a-jpeg.jpg')
  await writeFile(input, await readFile('images/world.png'))
  const [result] = await optimizeImages(input, path.join(root, 'output'))
  expect(result.status).toBe('error')
  expect(result.error).toContain('do not match')
  await expect(readFile(result.outputPath)).rejects.toMatchObject({ code: 'ENOENT' })
})
