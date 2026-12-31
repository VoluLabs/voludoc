import { compileContent } from './compiler.js';
import type { CompilationResult, CompilerOptions } from './types.js';

export interface FileChangeSet {
  added: string[];
  modified: string[];
  deleted: string[];
  unchanged: string[];
  hasChanges: boolean;
}

/**
 * Lightweight string hash for change detection.
 */
function computeStringHash(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

/**
 * In-memory incremental compiler cache for watch mode and fast development reloads.
 */
export class IncrementalCompilerCache {
  private fileHashes: Map<string, string> = new Map();
  private lastResult: CompilationResult | null = null;
  private cacheHits = 0;
  private cacheMisses = 0;
  private lastCompiledAt: string | null = null;

  /**
   * Detects changed, added, and deleted virtual files against the cache.
   */
  public detectChanges(files: Record<string, string>): FileChangeSet {
    const currentKeys = new Set(Object.keys(files));
    const cachedKeys = new Set(this.fileHashes.keys());

    const added: string[] = [];
    const modified: string[] = [];
    const unchanged: string[] = [];
    const deleted: string[] = [];

    for (const key of currentKeys) {
      const currentContent = files[key] || '';
      const currentHash = computeStringHash(currentContent);

      if (!this.fileHashes.has(key)) {
        added.push(key);
      } else if (this.fileHashes.get(key) !== currentHash) {
        modified.push(key);
      } else {
        unchanged.push(key);
      }
    }

    for (const key of cachedKeys) {
      if (!currentKeys.has(key)) {
        deleted.push(key);
      }
    }

    const hasChanges = added.length > 0 || modified.length > 0 || deleted.length > 0;

    return {
      added,
      modified,
      deleted,
      unchanged,
      hasChanges,
    };
  }

  /**
   * Updates cache state with new files and hashes.
   */
  public updateState(files: Record<string, string>, result: CompilationResult): void {
    this.fileHashes.clear();
    for (const [key, content] of Object.entries(files)) {
      this.fileHashes.set(key, computeStringHash(content || ''));
    }
    this.lastResult = result;
    this.lastCompiledAt = new Date().toISOString();
  }

  /**
   * Compiles content using cached state if unchanged or re-runs compiler if changed.
   */
  public async compileIncremental(
    options: CompilerOptions
  ): Promise<{ result: CompilationResult; changes: FileChangeSet; fromCache: boolean }> {
    const files = options.virtualFiles;

    // If not using virtualFiles, run standard compilation
    if (!files) {
      this.cacheMisses++;
      const result = await compileContent(options);
      this.lastResult = result;
      return {
        result,
        changes: { added: [], modified: [], deleted: [], unchanged: [], hasChanges: true },
        fromCache: false,
      };
    }

    const changes = this.detectChanges(files);

    if (!changes.hasChanges && this.lastResult) {
      this.cacheHits++;
      return {
        result: this.lastResult,
        changes,
        fromCache: true,
      };
    }

    this.cacheMisses++;
    const result = await compileContent(options);
    this.updateState(files, result);

    return {
      result,
      changes,
      fromCache: false,
    };
  }

  /**
   * Returns cache metrics.
   */
  public getStats(): {
    trackedFiles: number;
    cacheHits: number;
    cacheMisses: number;
    lastCompiledAt: string | null;
  } {
    return {
      trackedFiles: this.fileHashes.size,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      lastCompiledAt: this.lastCompiledAt,
    };
  }

  /**
   * Resets all cached files and results.
   */
  public clear(): void {
    this.fileHashes.clear();
    this.lastResult = null;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.lastCompiledAt = null;
  }
}
