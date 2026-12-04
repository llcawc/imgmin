// Run after pnpm build: node examples/advanced.js
import { optimizeImages } from '@pasmurno/imgmin'

const results = await optimizeImages('./images/wmap.jpg', './out/advanced', {
  configPath: './examples/config-example.json',
  convertWebp: true,
  convertAvif: true,
})
console.log(results)
process.exitCode = results.some(({ status }) => status === 'error') ? 1 : 0
