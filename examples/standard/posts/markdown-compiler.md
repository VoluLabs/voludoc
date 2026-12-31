---
kind: post
title: Building a Markdown Content Compiler
description: Deep dive into staged compiler architecture
publishedAt: 2026-08-20
categories:
  - engineering
  - architecture
tags:
  - typescript
  - compiler
---

# Building a Markdown Content Compiler

We explore the decoupled compiler pipeline:
1. Filesystem Scanner
2. Content Tree / Index
3. Page Semantics
4. Collections
5. Navigation
