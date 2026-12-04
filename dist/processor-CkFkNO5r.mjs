import { copyFile, lstat, mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import fs from "fs";
import path$1 from "path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { psimage } from "psimage";
import sharp from "sharp";
import Vinyl from "vinyl";
// src/utils/logger.ts
var LogLevel = /* @__PURE__ */ function(LogLevel) {
	LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
	LogLevel[LogLevel["INFO"] = 1] = "INFO";
	LogLevel[LogLevel["WARN"] = 2] = "WARN";
	LogLevel[LogLevel["ERROR"] = 3] = "ERROR";
	return LogLevel;
}(LogLevel || {});
let currentLevel = 1;
let verboseMode = false;
function setLevel(level) {
	if (typeof level === "string") currentLevel = LogLevel[level.toUpperCase()] ?? 1;
	else currentLevel = level;
}
function setVerbose(verbose) {
	verboseMode = verbose;
	if (verbose) currentLevel = 0;
}
function format(level, message) {
	if (verboseMode) return `[${(/* @__PURE__ */ new Date()).toISOString()}] [${level}] ${message}`;
	return message;
}
function debug(message) {
	if (currentLevel <= 0) console.log(format("DEBUG", message));
}
function info(message) {
	if (currentLevel <= 1) console.log(format("INFO", message));
}
function warn(message) {
	if (currentLevel <= 2) console.warn(format("WARN", message));
}
function error(message) {
	if (currentLevel <= 3) console.error(format("ERROR", message));
}
const logger = {
	debug,
	info,
	warn,
	error,
	setLevel,
	setVerbose
};
// src/config/schema.ts
/**
* Configuration validation schema using Zod
* Ensures type safety and runtime validation
*/
const JPGOptionsSchema = z.object({
	quality: z.number().int().min(1).max(100).default(80),
	progressive: z.boolean().default(true),
	removeMetadata: z.boolean().default(true),
	chromaSubsampling: z.enum([
		"4:4:4",
		"4:2:2",
		"4:2:0"
	]).optional()
});
const PNGOptionsSchema = z.object({
	compressionLevel: z.number().int().min(1).max(9).default(9),
	progressive: z.boolean().default(false),
	removeMetadata: z.boolean().default(true)
});
const GIFOptionsSchema = z.object({
	optimizationLevel: z.number().int().min(1).max(3).default(3),
	removeMetadata: z.boolean().default(true)
});
const SVGOptionsSchema = z.object({ minify: z.boolean().default(true) });
const ConvertOptionsSchema = z.object({
	enabled: z.boolean().default(false),
	quality: z.number().int().min(1).max(100).default(80)
});
const OutputOptionsSchema = z.object({
	preserveStructure: z.boolean().default(true),
	suffix: z.string().refine((suffix) => !/[/\\:*?"<>|]/u.test(suffix) && [...suffix].every((character) => character.charCodeAt(0) >= 32), "Invalid output suffix").default("")
});
const ImageFormatConfigSchema = z.object({
	jpg: JPGOptionsSchema,
	png: PNGOptionsSchema,
	gif: GIFOptionsSchema,
	svg: SVGOptionsSchema
});
const ConvertToConfigSchema = z.object({
	webp: ConvertOptionsSchema,
	avif: ConvertOptionsSchema
});
const ImgminConfigSchema = z.object({
	formats: ImageFormatConfigSchema,
	convertTo: ConvertToConfigSchema,
	output: OutputOptionsSchema,
	workers: z.number().int().min(1).max(16).default(1),
	verbose: z.boolean().default(false),
	recursive: z.boolean().optional(),
	dryRun: z.boolean().optional()
});
/**
* Validate configuration object
* @throws {z.ZodError} if validation fails
*/
function validateConfig(config) {
	return ImgminConfigSchema.parse(config);
}
// src/file-scanner/file-scanner.ts
/**
* File Scanner - рекурсивный поиск изображений в директориях
*/
const DEFAULT_EXTENSIONS = [
	".jpg",
	".jpeg",
	".png",
	".gif",
	".svg",
	".webp",
	".avif"
];
/**
* Нормализация расширений файлов
*/
function normalizeExtensions(extensions) {
	if (!extensions || extensions.length === 0) return DEFAULT_EXTENSIONS;
	return extensions.map((ext) => {
		if (!ext.startsWith(".")) return `.${ext}`;
		return ext.toLowerCase();
	});
}
/**
* Сканирование одной директории (не рекурсивно)
*/
function scanDirectory(dir, extensions) {
	const files = [];
	try {
		const entries = fs.readdirSync(dir, { withFileTypes: true });
		for (const entry of entries) {
			const fullPath = path$1.join(dir, entry.name);
			if (entry.isFile()) {
				const ext = path$1.extname(entry.name).toLowerCase();
				if (extensions.includes(ext)) {
					const stats = fs.statSync(fullPath);
					files.push({
						path: fullPath,
						filename: entry.name,
						extension: ext,
						size: stats.size
					});
				}
			}
		}
	} catch (error) {
		logger.warn(`Failed to scan directory ${dir}: ${error instanceof Error ? error.message : String(error)}`);
	}
	return files;
}
/**
* Рекурсивное сканирование директории
*/
function scanDirectoryRecursive(dir, extensions, excludeDirectory) {
	const files = [];
	try {
		const entries = fs.readdirSync(dir, { withFileTypes: true });
		for (const entry of entries) {
			const fullPath = path$1.join(dir, entry.name);
			try {
				if (entry.isDirectory()) {
					if (fullPath === excludeDirectory) continue;
					const subFiles = scanDirectoryRecursive(fullPath, extensions, excludeDirectory);
					files.push(...subFiles);
				} else if (entry.isFile()) {
					const ext = path$1.extname(entry.name).toLowerCase();
					if (extensions.includes(ext)) {
						const stats = fs.statSync(fullPath);
						files.push({
							path: fullPath,
							filename: entry.name,
							extension: ext,
							size: stats.size
						});
					}
				}
			} catch (error) {
				logger.warn(`Failed to process ${fullPath}: ${error instanceof Error ? error.message : String(error)}`);
			}
		}
	} catch (error) {
		logger.warn(`Failed to scan directory ${dir}: ${error instanceof Error ? error.message : String(error)}`);
	}
	return files;
}
/**
* Основная функция сканирования файлов
*/
function scanFiles(inputDir, options = {}) {
	const { recursive = false, extensions } = options;
	const normalizedExtensions = normalizeExtensions(extensions);
	if (!fs.existsSync(inputDir)) {
		logger.error(`Input directory does not exist: ${inputDir}`);
		return [];
	}
	if (!fs.statSync(inputDir).isDirectory()) {
		logger.error(`Path is not a directory: ${inputDir}`);
		return [];
	}
	logger.info(`🔍 Scanning directory: ${inputDir}`);
	logger.debug(`Recursive: ${recursive}, Extensions: ${normalizedExtensions.join(", ")}`);
	const files = recursive ? scanDirectoryRecursive(inputDir, normalizedExtensions, options.excludeDirectory) : scanDirectory(inputDir, normalizedExtensions);
	logger.info(`✅ Found ${files.length} image files`);
	return files;
}
/**
* Сканирование всех файлов без фильтра (рекурсивно или нет)
*/
function scanAllFilesRecursive(dir, recursive, excludeDirectory) {
	const files = [];
	try {
		const entries = fs.readdirSync(dir, { withFileTypes: true });
		for (const entry of entries) {
			const fullPath = path$1.join(dir, entry.name);
			try {
				if (entry.isDirectory()) {
					if (fullPath === excludeDirectory) continue;
					if (recursive) {
						const subFiles = scanAllFilesRecursive(fullPath, recursive, excludeDirectory);
						files.push(...subFiles);
					}
				} else if (entry.isFile()) {
					const ext = path$1.extname(entry.name).toLowerCase();
					const stats = fs.statSync(fullPath);
					files.push({
						path: fullPath,
						filename: entry.name,
						extension: ext,
						size: stats.size
					});
				}
			} catch (error) {
				logger.warn(`Failed to process ${fullPath}: ${error instanceof Error ? error.message : String(error)}`);
			}
		}
	} catch (error) {
		logger.warn(`Failed to scan directory ${dir}: ${error instanceof Error ? error.message : String(error)}`);
	}
	return files;
}
/**
* Сканирование всех файлов (для обработки и копирования)
*/
function scanAllFiles(inputDir, options = {}) {
	const { recursive = true } = options;
	if (!fs.existsSync(inputDir)) {
		logger.error(`Input directory does not exist: ${inputDir}`);
		return [];
	}
	if (!fs.statSync(inputDir).isDirectory()) {
		logger.error(`Path is not a directory: ${inputDir}`);
		return [];
	}
	logger.debug(`🔍 Scanning all files in directory: ${inputDir} (recursive: ${recursive})`);
	const files = scanAllFilesRecursive(inputDir, recursive, options.excludeDirectory);
	logger.debug(`✅ Found ${files.length} total files`);
	return files;
}
// src/optimizers/psimage-engine.ts
async function inspectImage(input, format) {
	const metadata = await sharp(input).metadata();
	const expected = format === "jpg" ? "jpeg" : format === "avif" ? "heif" : format;
	if (metadata.format !== expected || format === "avif" && metadata.compression !== "av1") throw new Error("Image contents do not match the filename extension");
	return metadata;
}
async function encodeImage(input, source, config, convert) {
	const { jpg, png, gif } = config.formats;
	const sample = jpg.chromaSubsampling && {
		"4:4:4": [
			"1x1",
			"1x1",
			"1x1"
		],
		"4:2:2": [
			"2x1",
			"1x1",
			"1x1"
		],
		"4:2:0": [
			"2x2",
			"1x1",
			"1x1"
		]
	}[jpg.chromaSubsampling];
	const transform = psimage({
		silent: true,
		convert,
		mozjpegOptions: {
			quality: jpg.quality,
			progressive: jpg.progressive,
			sample
		},
		optipngOptions: {
			optimizationLevel: Math.min(png.compressionLevel, 7),
			interlaced: png.progressive,
			errorRecovery: false
		},
		gifsicleOptions: { optimizationLevel: gif.optimizationLevel },
		svgoOptions: {
			plugins: ["preset-default"],
			multipass: true
		},
		webpOptions: { quality: config.convertTo.webp.quality },
		avifOptions: { quality: config.convertTo.avif.quality }
	});
	const file = new Vinyl({
		path: source,
		contents: input
	});
	let output;
	await pipeline(Readable.from([file]), transform, async (files) => {
		for await (const result of files) if (result.isBuffer()) output = result.contents;
	});
	if (!output?.length) throw new Error("psimage did not produce an image");
	return output;
}
// src/processor/processor.ts
const formats = /* @__PURE__ */ new Map([
	[".jpg", "jpg"],
	[".jpeg", "jpg"],
	[".png", "png"],
	[".gif", "gif"],
	[".svg", "svg"],
	[".webp", "webp"],
	[".avif", "avif"]
]);
function isImageFile(extension) {
	return formats.has(extension.toLowerCase());
}
function reduction(input, output) {
	return input ? Math.round((1 - output / input) * 1e4) / 100 : 0;
}
async function resolveDestination(destination) {
	try {
		return await realpath(destination);
	} catch (error) {
		if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
		const parent = path.dirname(destination);
		if (parent === destination) throw error;
		return path.join(await resolveDestination(parent), path.basename(destination));
	}
}
async function writeNewFile(output, contents) {
	const directory = path.dirname(output);
	if (path.relative(directory, await resolveDestination(directory)) !== "") throw new Error("Output directory resolves through a symbolic link");
	await mkdir(directory, { recursive: true });
	if (!await writeFile(output, contents, { flag: "wx" }).then(() => true, (error) => {
		if (error instanceof Error && "code" in error && error.code === "EEXIST") return false;
		throw error;
	})) {
		const existing = await lstat(output);
		if (!existing.isFile() || existing.size !== contents.length || !(await readFile(output)).equals(contents)) throw new Error("Output already exists; use a different output directory or suffix");
	}
}
async function copyNewFile(output, source) {
	const directory = path.dirname(output);
	if (path.relative(directory, await resolveDestination(directory)) !== "") throw new Error("Output directory resolves through a symbolic link");
	await mkdir(directory, { recursive: true });
	if (!await copyFile(source, output, 1).then(() => true, (error) => {
		if (error instanceof Error && "code" in error && error.code === "EEXIST") return false;
		throw error;
	})) {
		const existing = await lstat(output);
		const sourceStats = await stat(source);
		if (!existing.isFile() || existing.size !== sourceStats.size || existing.mtimeMs !== sourceStats.mtimeMs) throw new Error("Output already exists; use a different output directory");
	}
}
var Processor = class {
	constructor(inputDir, outputDir, config, progressCallback, errorCallback) {
		this.inputDir = inputDir;
		this.outputDir = outputDir;
		this.progressCallback = progressCallback;
		this.errorCallback = errorCallback;
		this.results = [];
		this.processingTime = 0;
		this.config = validateConfig(config);
	}
	async process() {
		const started = Date.now();
		const input = await realpath(this.inputDir);
		const output = await resolveDestination(path.resolve(this.outputDir));
		const inputStats = await stat(input);
		if (!inputStats.isDirectory() && !inputStats.isFile()) throw new Error("Input must be an image or directory");
		const inputRoot = inputStats.isDirectory() ? input : path.dirname(input);
		if (path.relative(inputRoot, output) === "") throw new Error("Choose a different output directory to protect the originals");
		const extension = path.extname(input).toLowerCase();
		if (inputStats.isFile() && !formats.has(extension)) throw new Error("Unsupported input extension");
		const allFiles = inputStats.isDirectory() ? scanAllFiles(input, {
			recursive: this.config.recursive ?? true,
			excludeDirectory: output
		}) : [{
			path: input,
			filename: path.basename(input),
			extension,
			size: inputStats.size
		}];
		const imageFiles = allFiles.filter((file) => isImageFile(file.extension));
		const otherFiles = allFiles.filter((file) => !isImageFile(file.extension));
		const results = [];
		const reserved = /* @__PURE__ */ new Set();
		const imageJobs = imageFiles.map((file) => {
			const relative = this.config.output.preserveStructure ? path.relative(inputRoot, file.path) : file.filename;
			const name = path.parse(relative);
			const primary = path.join(output, name.dir, name.name + this.config.output.suffix + name.ext);
			const targets = [primary];
			if ([
				".jpg",
				".jpeg",
				".png",
				".gif"
			].includes(file.extension)) {
				for (const format of ["webp", "avif"]) if (this.config.convertTo[format].enabled) {
					const converted = path.join(output, name.dir, name.name + this.config.output.suffix + "." + format);
					targets.push(converted);
				}
			}
			const keys = targets.map((target) => process.platform === "win32" ? target.toLowerCase() : target);
			const conflict = keys.some((key) => reserved.has(key));
			keys.forEach((key) => reserved.add(key));
			return {
				file,
				primary,
				targets,
				conflict,
				type: "image"
			};
		});
		const otherJobs = otherFiles.map((file) => {
			const relative = this.config.output.preserveStructure ? path.relative(inputRoot, file.path) : file.filename;
			const outputPath = path.join(output, relative);
			const key = process.platform === "win32" ? outputPath.toLowerCase() : outputPath;
			const conflict = reserved.has(key);
			reserved.add(key);
			return {
				file,
				outputPath,
				conflict,
				type: "file"
			};
		});
		const jobs = [...imageJobs, ...otherJobs];
		let next = 0;
		let completed = 0;
		const worker = async () => {
			while (next < jobs.length) {
				const index = next++;
				const job = jobs[index];
				const fileStarted = Date.now();
				if (job.type === "image") {
					const { file, primary, targets, conflict } = job;
					const result = {
						inputPath: file.path,
						outputPath: primary,
						inputSize: file.size,
						outputSize: 0,
						ratio: 0,
						format: file.extension.slice(1),
						time: 0,
						status: "error"
					};
					try {
						if (conflict) throw new Error("Conflicting output name; use separate directories or rename the inputs");
						await this.processFile(file, targets, result);
					} catch (error) {
						const failure = error instanceof Error ? error : new Error(String(error));
						result.status = "error";
						result.error = failure.message;
						this.errorCallback?.(failure, file.path);
					}
					result.time = Date.now() - fileStarted;
					results[index] = result;
				} else {
					const { file, outputPath, conflict } = job;
					const result = {
						inputPath: file.path,
						outputPath,
						inputSize: file.size,
						outputSize: file.size,
						ratio: 0,
						format: file.extension.slice(1),
						time: 0,
						status: "error"
					};
					try {
						if (conflict) throw new Error("Conflicting output name; use separate directories");
						if (!this.config.dryRun) await copyNewFile(outputPath, file.path);
						result.status = "success";
					} catch (error) {
						const failure = error instanceof Error ? error : new Error(String(error));
						result.status = "error";
						result.error = failure.message;
						this.errorCallback?.(failure, file.path);
					}
					result.time = Date.now() - fileStarted;
					results[index] = result;
				}
				completed++;
				this.progressCallback?.({
					current: completed,
					total: jobs.length,
					percentage: Math.round(completed / jobs.length * 100),
					currentFile: job.file.filename,
					status: "processing"
				});
			}
		};
		await Promise.all(Array.from({ length: Math.min(jobs.length, this.config.workers ?? 1) }, worker));
		this.progressCallback?.({
			current: jobs.length,
			total: jobs.length,
			percentage: 100,
			status: "completed"
		});
		this.processingTime = Date.now() - started;
		this.results = results;
		return results;
	}
	async processFile(file, targets, result) {
		const format = formats.get(file.extension);
		if (!format) throw new Error("Unsupported image format");
		const input = await readFile(file.path);
		const metadata = await inspectImage(input, format);
		const animated = (metadata.pages ?? 1) > 1;
		const colorOrOrientation = Boolean(metadata.icc || metadata.orientation && metadata.orientation !== 1);
		const formatConfig = format === "jpg" || format === "png" || format === "gif" ? this.config.formats[format] : void 0;
		const preserveMetadata = formatConfig?.removeMetadata === false;
		const copy = animated || colorOrOrientation || preserveMetadata;
		const encoded = !copy && (formatConfig || format === "svg" && this.config.formats.svg.minify) && !this.config.dryRun ? await encodeImage(input, file.path, this.config, "none") : input;
		const contents = encoded.length < input.length ? encoded : input;
		const warnings = [];
		if (copy) warnings.push("Original copied to preserve animation, orientation, color profile or requested metadata");
		result.warnings = warnings;
		if (this.config.dryRun) {
			result.status = "skipped";
			result.outputSize = input.length;
			return;
		}
		await writeNewFile(result.outputPath, contents);
		result.outputSize = contents.length;
		result.ratio = reduction(input.length, contents.length);
		if (!copy) for (const target of targets.slice(1)) {
			const conversion = path.extname(target) === ".webp" ? "webp" : "avif";
			const start = Date.now();
			const converted = await encodeImage(input, file.path, this.config, conversion);
			await inspectImage(converted, conversion);
			await writeNewFile(target, converted);
			result.conversions ??= [];
			result.conversions.push({
				format: conversion,
				outputPath: target,
				outputSize: converted.length,
				ratio: reduction(input.length, converted.length),
				time: Date.now() - start
			});
		}
		result.status = "success";
	}
	getResults() {
		return this.results;
	}
	getStats() {
		const successCount = this.results.filter((result) => result.status === "success").length;
		const errorCount = this.results.filter((result) => result.status === "error").length;
		const success = this.results.filter((result) => result.status === "success");
		const totalInputSize = success.reduce((sum, result) => sum + result.inputSize, 0);
		const totalOutputSize = success.reduce((sum, result) => sum + result.outputSize, 0);
		return {
			totalFiles: this.results.length,
			processedFiles: this.results.length,
			successCount,
			errorCount,
			skippedCount: this.results.length - successCount - errorCount,
			totalInputSize,
			totalOutputSize,
			totalReduction: totalInputSize - totalOutputSize,
			averageRatio: reduction(totalInputSize, totalOutputSize),
			processingTime: this.processingTime,
			filesPerSecond: this.processingTime ? Math.round(this.results.length * 1e3 / this.processingTime) : 0
		};
	}
};
async function processImages(inputDir, outputDir, config, progressCallback, errorCallback) {
	return new Processor(inputDir, outputDir, config, progressCallback, errorCallback).process();
}
export { logger as a, validateConfig as i, processImages as n, scanFiles as r, Processor as t };

//# sourceMappingURL=processor-CkFkNO5r.mjs.map