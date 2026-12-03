import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    cli: 'src/cli.ts',
    processor: 'src/processor/index.ts',
  },
  format: ['esm'],
  dts: true,
  clean: true,
})
