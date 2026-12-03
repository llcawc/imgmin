// Run after pnpm build: node examples/basic.js
import { optimizeImages } from 'imgmin'

const results = await optimizeImages('./images/wmap.jpg', './out/basic')
console.log(results)
process.exitCode = results.some(({ status }) => status === 'error') ? 1 : 0
