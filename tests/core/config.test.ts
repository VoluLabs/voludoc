import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config/loader.js';
import { SiteConfigSchema } from '../../src/config/schema.js';

describe('YAML Config Loader & Validation', () => {
  it('should load and validate valid YAML config', () => {
    const yamlContent = `
title: Developer Portal
description: Official developer documentation
baseUrl: https://docs.example.com
navigation:
  - source: introduction
    title: Start Here
    description: Quick orientation
  - source: tutorials/basic.md
    title: Basic Walkthrough
  - source: about.md
    title: About Us
`;

    const virtualFiles = {
      'content/config.yaml': yamlContent,
    };

    const result = loadConfig('content', undefined, virtualFiles);
    expect(result.config.title).toBe('Developer Portal');
    expect(result.config.description).toBe('Official developer documentation');
    expect(result.config.navigation?.length).toBe(3);
    expect(result.config.navigation?.[0].source).toBe('introduction');
    expect(result.config.navigation?.[0].title).toBe('Start Here');
  });

  it('should automatically discover config files (.contentrc.yaml, config.yml, etc.)', () => {
    const virtualFiles = {
      'content/.contentrc.yaml': 'title: Discovered Config',
    };

    const result = loadConfig('content', undefined, virtualFiles);
    expect(result.config.title).toBe('Discovered Config');
  });

  it('should provide default configuration when no config file exists', () => {
    const virtualFiles = {};
    const result = loadConfig('my-project', undefined, virtualFiles);
    expect(result.config.title).toBe('My Project');
    expect(result.configPath).toBeUndefined();
  });

  it('should reject invalid schema with clear error diagnostics', () => {
    const invalidYaml = `
title: 12345
navigation:
  - source: "" # empty source is invalid
`;

    const virtualFiles = {
      'content/config.yaml': invalidYaml,
    };

    expect(() => loadConfig('content', undefined, virtualFiles)).toThrow(/Invalid configuration schema/);
  });

  it('should reject invalid YAML syntax with descriptive error', () => {
    const brokenYaml = `
title: [unclosed list
navigation: :: broken
`;

    const virtualFiles = {
      'content/config.yaml': brokenYaml,
    };

    expect(() => loadConfig('content', undefined, virtualFiles)).toThrow(/Invalid YAML syntax/);
  });
});
