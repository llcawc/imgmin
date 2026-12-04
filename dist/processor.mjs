import { n as processImages, t as Processor } from "./processor-CkFkNO5r.mjs";
// src/processor/progress.ts
/**
* Simple progress tracker
*/
var SimpleProgressTracker = class {
	constructor() {
		this.progress = {
			current: 0,
			total: 0,
			percentage: 0,
			status: "pending"
		};
	}
	update(progress) {
		this.progress = progress;
		this.displayProgress();
	}
	complete() {
		this.progress.status = "completed";
		this.progress.percentage = 100;
		this.displayProgress();
	}
	getProgress() {
		return { ...this.progress };
	}
	displayProgress() {
		if (this.progress.currentFile) console.log(`[${this.progress.current}/${this.progress.total}] ${this.progress.percentage}% - ${this.progress.currentFile}`);
	}
};
/**
* Silent progress tracker (no console output)
*/
var SilentProgressTracker = class {
	constructor() {
		this.progress = {
			current: 0,
			total: 0,
			percentage: 0,
			status: "pending"
		};
	}
	update(progress) {
		this.progress = progress;
	}
	complete() {
		this.progress.status = "completed";
		this.progress.percentage = 100;
	}
	getProgress() {
		return { ...this.progress };
	}
};
/**
* Detailed progress tracker with timing
*/
var DetailedProgressTracker = class {
	constructor() {
		this.progress = {
			current: 0,
			total: 0,
			percentage: 0,
			status: "pending"
		};
		this.startTime = Date.now();
		this.lastUpdate = Date.now();
	}
	update(progress) {
		this.progress = progress;
		const elapsed = Date.now() - this.startTime;
		const estimatedRemaining = elapsed / progress.percentage * 100 - elapsed;
		this.displayDetailedProgress(estimatedRemaining);
		this.lastUpdate = Date.now();
	}
	complete() {
		this.progress.status = "completed";
		this.progress.percentage = 100;
		const totalTime = (Date.now() - this.startTime) / 1e3;
		console.log(`\n✅ Completed in ${totalTime.toFixed(2)}s`);
	}
	getProgress() {
		return { ...this.progress };
	}
	displayDetailedProgress(estimatedRemaining) {
		const mins = Math.floor(estimatedRemaining / 6e4);
		const secs = Math.floor(estimatedRemaining % 6e4 / 1e3);
		if (this.progress.currentFile) console.log(`[${this.progress.current}/${this.progress.total}] ${this.progress.percentage}% - ${this.progress.currentFile} - ETA: ${mins}m ${secs}s`);
	}
};
// src/processor/index.ts
var processor_default = Processor;
export { DetailedProgressTracker, Processor, SilentProgressTracker, SimpleProgressTracker, processor_default as default, processImages };

//# sourceMappingURL=processor.mjs.map