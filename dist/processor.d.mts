/**
 * Processor module exports
 */
import { c as ProcessingProgress, d as ProcessorOptions, f as ProgressCallback, l as ProcessingStats, n as processImages, s as ErrorCallback, t as Processor, u as ProcessorConfig } from "./processor-DONOnDZL.mjs";
interface ProgressTracker {
  update(progress: ProcessingProgress): void;
  complete(): void;
  getProgress(): ProcessingProgress;
}
/**
 * Simple progress tracker
 */
export declare class SimpleProgressTracker implements ProgressTracker {
  private progress;
  update(progress: ProcessingProgress): void;
  complete(): void;
  getProgress(): ProcessingProgress;
  private displayProgress;
}
/**
 * Silent progress tracker (no console output)
 */
export declare class SilentProgressTracker implements ProgressTracker {
  private progress;
  update(progress: ProcessingProgress): void;
  complete(): void;
  getProgress(): ProcessingProgress;
}
/**
 * Detailed progress tracker with timing
 */
export declare class DetailedProgressTracker implements ProgressTracker {
  private progress;
  private startTime;
  private lastUpdate;
  update(progress: ProcessingProgress): void;
  complete(): void;
  getProgress(): ProcessingProgress;
  private displayDetailedProgress;
}
export { ErrorCallback, ProcessingProgress, ProcessingStats, Processor, Processor as default, ProcessorConfig, ProcessorOptions, ProgressCallback, type ProgressTracker, processImages };
//# sourceMappingURL=processor.d.mts.map