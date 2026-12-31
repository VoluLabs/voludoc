import YAML from 'yaml';
import fs from 'node:fs';
import path from 'node:path';
import type { SiteConfig } from '../core/types.js';
import { getBaseName, joinPaths, normalizePath } from '../utils/paths.js';
import { humanizeName } from '../utils/strings.js';
import { SiteConfigSchema } from './schema.js';

const CANDIDATE_CONFIG_NAMES = [
  'voludoc.config.yaml',
  'voludoc.config.yml',
  'voludoc.config.json',
  'config.yaml',
  'config.yml',
  'config.json',
  '.site.json',
  'site.config.yaml',
  'site.config.yml',
  'site.config.json',
  '.contentrc.yaml',
  '.contentrc.yml',
  '.contentrc.json',
  'content.yaml',
  'content.yml',
  'content.json',
];

export interface LoadConfigResult {
  config: SiteConfig;
  configPath?: string;
}

/**
 * Loads, parses and validates YAML configuration.
 * 100% browser-safe and isomorphic.
 */
export function loadConfig(
  contentDir: string,
  explicitConfigPath?: string,
  virtualFiles?: Record<string, string>
): LoadConfigResult {
  let rawContent: string | null = null;
  let resolvedConfigPath: string | undefined = undefined;

  if (virtualFiles) {
    // In-memory virtual mode (Browser playground & Unit tests)
    if (explicitConfigPath) {
      const norm = normalizePath(explicitConfigPath);
      if (virtualFiles[norm] !== undefined) {
        rawContent = virtualFiles[norm];
        resolvedConfigPath = norm;
      } else {
        throw new Error(`Configuration file not found in virtual filesystem: ${explicitConfigPath}`);
      }
    } else {
      for (const candidate of CANDIDATE_CONFIG_NAMES) {
        const fullCandidate = joinPaths(contentDir, candidate);
        const rootCandidate = normalizePath(candidate);
        if (virtualFiles[fullCandidate] !== undefined) {
          rawContent = virtualFiles[fullCandidate];
          resolvedConfigPath = fullCandidate;
          break;
        } else if (virtualFiles[rootCandidate] !== undefined) {
          rawContent = virtualFiles[rootCandidate];
          resolvedConfigPath = rootCandidate;
          break;
        }
      }
    }
  } else {
    // Node.js disk filesystem mode
    if (typeof process === 'undefined' || !process.versions?.node) {
      throw new Error('Disk configuration loading is only supported in Node.js runtime.');
    }

    if (explicitConfigPath) {
      const resolvedPath = path.resolve(explicitConfigPath);
      if (!fs.existsSync(resolvedPath)) {
        throw new Error(`Configuration file not found at: ${explicitConfigPath}`);
      }
      try {
        rawContent = fs.readFileSync(resolvedPath, 'utf-8');
        resolvedConfigPath = resolvedPath;
      } catch (err: unknown) {
        throw new Error(`Unable to read configuration file at ${explicitConfigPath}: ${err instanceof Error ? err.message : String(err)}`);
      }
    } else {
      for (const candidate of CANDIDATE_CONFIG_NAMES) {
        const candidatePath = path.join(contentDir, candidate);
        if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
          try {
            rawContent = fs.readFileSync(candidatePath, 'utf-8');
            resolvedConfigPath = candidatePath;
            break;
          } catch (err: unknown) {
            throw new Error(`Unable to read discovered configuration file at ${candidatePath}: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      }
    }
  }

  // If no config file was found, generate sensible defaults
  if (rawContent === null) {
    const defaultTitle = humanizeName(getBaseName(contentDir)) || 'Documentation';
    return {
      config: {
        title: defaultTitle,
      },
      configPath: undefined,
    };
  }

  // Parse YAML
  let parsedYaml: unknown;
  try {
    parsedYaml = YAML.parse(rawContent);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid YAML syntax in configuration file (${resolvedConfigPath}):\n${errorMsg}`);
  }

  // If the YAML was empty or whitespace only
  if (parsedYaml === null || parsedYaml === undefined) {
    parsedYaml = {};
  }

  // Validate with Zod
  const parseResult = SiteConfigSchema.safeParse(parsedYaml);
  if (!parseResult.success) {
    const issues = parseResult.error.issues
      .map((issue) => `  - [${issue.path.join('.') || 'root'}]: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid configuration schema in ${resolvedConfigPath}:\n${issues}`);
  }

  const config = parseResult.data;
  if (!config.title) {
    config.title = humanizeName(getBaseName(contentDir)) || 'Documentation';
  }

  return {
    config,
    configPath: resolvedConfigPath,
  };
}
