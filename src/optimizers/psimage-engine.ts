import type { ImgminConfig } from '../types/config.ts'

import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

import { psimage } from 'psimage'
import sharp from 'sharp'
import Vinyl from 'vinyl'

export type InputFormat = 'jpg' | 'png' | 'gif' | 'svg' | 'webp' | 'avif'
export type ConversionFormat = 'webp' | 'avif'

export async function inspectImage(input: Buffer, format: InputFormat) {
  const metadata = await sharp(input).metadata()
  const expected = format === 'jpg' ? 'jpeg' : format === 'avif' ? 'heif' : format
  if (metadata.format !== expected || (format === 'avif' && metadata.compression !== 'av1')) {
    throw new Error('Image contents do not match the filename extension')
  }
  return metadata
}

export async function encodeImage(
  input: Buffer,
  source: string,
  config: ImgminConfig,
  convert: ConversionFormat | 'none',
): Promise<Buffer> {
  const { jpg, png, gif } = config.formats
  const sampling = { '4:4:4': ['1x1', '1x1', '1x1'], '4:2:2': ['2x1', '1x1', '1x1'], '4:2:0': ['2x2', '1x1', '1x1'] }
  const sample = jpg.chromaSubsampling && sampling[jpg.chromaSubsampling]
  const transform = psimage({
    silent: true,
    convert,
    mozjpegOptions: { quality: jpg.quality, progressive: jpg.progressive, sample },
    optipngOptions: {
      optimizationLevel: Math.min(png.compressionLevel, 7),
      interlaced: png.progressive,
      errorRecovery: false,
    },
    gifsicleOptions: { optimizationLevel: gif.optimizationLevel },
    svgoOptions: { plugins: ['preset-default'], multipass: true },
    webpOptions: { quality: config.convertTo.webp.quality },
    avifOptions: { quality: config.convertTo.avif.quality },
  })

  const file = new Vinyl({ path: source, contents: input })
  let output: Buffer | undefined
  // The public psimage API is an object-mode Transform, not a buffer function.
  await pipeline(Readable.from([file]), transform, async (files: AsyncIterable<Vinyl>) => {
    for await (const result of files) {
      if (result.isBuffer()) {
        output = result.contents
      }
    }
  })
  if (!output?.length) {
    throw new Error('psimage did not produce an image')
  }
  return output
}
