import { readFileSync } from "node:fs";
import { i as validateConfig } from "./processor-C10mz4y_.mjs";
const DEFAULT_CONFIG = {
	formats: {
		jpg: {
			quality: 80,
			progressive: true,
			removeMetadata: true,
			chromaSubsampling: "4:2:0"
		},
		png: {
			compressionLevel: 9,
			progressive: false,
			removeMetadata: true
		},
		gif: {
			optimizationLevel: 3,
			removeMetadata: true
		},
		svg: { minify: true }
	},
	convertTo: {
		webp: {
			enabled: false,
			quality: 80
		},
		avif: {
			enabled: false,
			quality: 60
		}
	},
	output: {
		preserveStructure: true,
		suffix: ""
	},
	workers: 1,
	verbose: false
};
/**
* Get all default configurations
*/
function getAllDefaults() {
	return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}
// src/config/config-manager.ts
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readConfig(path) {
	const json = JSON.parse(readFileSync(path, "utf8"));
	if (!isRecord(json)) throw new Error("Expected a JSON configuration object");
	return json;
}
function merge(defaults, overrides) {
	return Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
		if (!Object.prototype.hasOwnProperty.call(overrides, key)) return [key, value];
		const override = overrides[key];
		return [key, isRecord(value) && isRecord(override) ? merge(value, override) : override];
	}));
}
function applyOverrides(config, options) {
	if (options.quality !== void 0) config.formats.jpg.quality = options.quality;
	if (options.removeMetadata !== void 0) for (const format of [
		config.formats.jpg,
		config.formats.png,
		config.formats.gif
	]) format.removeMetadata = options.removeMetadata;
	config.convertTo.webp.enabled = options.convertWebp ?? config.convertTo.webp.enabled;
	config.convertTo.avif.enabled = options.convertAvif ?? config.convertTo.avif.enabled;
	config.workers = options.workers ?? config.workers;
	config.verbose = options.verbose ?? config.verbose;
	if (options.recursive !== void 0) config.recursive = options.recursive;
	if (options.dryRun !== void 0) config.dryRun = options.dryRun;
	return config;
}
function loadConfig(options = {}) {
	const defaults = getAllDefaults();
	const config = options.configPath ? validateConfig(merge({
		...defaults,
		recursive: void 0,
		dryRun: void 0
	}, readConfig(options.configPath))) : defaults;
	return validateConfig(applyOverrides(config, {
		...options.cliOptions,
		verbose: options.verbose ?? options.cliOptions?.verbose
	}));
}
export { getAllDefaults as n, loadConfig as t };

//# sourceMappingURL=config-manager-CyrI9uG1.mjs.map