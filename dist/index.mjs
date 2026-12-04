import { n as getAllDefaults, t as loadConfig } from "./config-manager-CyrI9uG1.mjs";
import { a as logger, n as processImages, r as scanFiles, t as Processor } from "./processor-C10mz4y_.mjs";
// src/index.ts
/**
* Main API function to optimize images in a directory
* @param inputDir - Input directory path
* @param outputDir - Output directory path
* @param options - Configuration options
* @param onProgress - Optional progress callback
* @param onError - Optional error callback
* @returns Array of processing results
*
* @example
* ```typescript
* import { optimizeImages } from '@pasmurno/imgmin'
*
* const results = await optimizeImages('./images', './optimized', {
*   quality: 80,
*   verbose: true
* })
* ```
*/
async function optimizeImages(inputDir, outputDir, options = {}, onProgress, onError) {
	const config = loadConfig({
		configPath: options.configPath ?? options.config,
		cliOptions: options
	});
	return new Processor(inputDir, outputDir, config, onProgress, onError).process();
}
/**
* Get default configuration
* @returns Default configuration object
*
* @example
* ```typescript
* import { getDefaultConfig } from '@pasmurno/imgmin'
*
* const config = getDefaultConfig()
* ```
*/
function getDefaultConfig() {
	return getAllDefaults();
}
/**
* Scan directory for image files
* @param directory - Directory path
* @param recursive - Scan recursively
* @returns Array of scanned files
*/
async function scanImages(directory, recursive = true) {
	return scanFiles(directory, { recursive });
}
var src_default = {
	optimizeImages,
	getDefaultConfig,
	scanImages,
	logger
};
export { Processor, src_default as default, getDefaultConfig, loadConfig, logger, optimizeImages, processImages as processImagesLow, scanFiles, scanImages };

//# sourceMappingURL=index.mjs.map