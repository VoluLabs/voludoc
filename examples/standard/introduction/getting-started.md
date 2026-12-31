---
kind: page
title: Quickstart Guide
order: 1
---

# Quickstart Guide

Welcome to the Developer Platform! This guide walks you through authenticating and compiling your first content pipeline.

## Compilation Flow

```mermaid
graph LR
  A[Markdown Files] --> B[Scanner & Parser]
  B --> C[Content Index]
  C --> D[Navigation & Link Resolver]
  D --> E[Static HTML Website]
```

## Prerequisites

Before installing the CLI, ensure you have Node.js v18 or later installed on your system.

## Installation Steps

Check our comprehensive [Installation Guide](installation.md) or run the command below:

```bash
npm install -g voludoc
voludoc export ./content
```

## Next Steps

Explore our [Interactive Tutorials](../tutorials/basic.md) or read about [Engineering Articles](../collections/engineering.md).
