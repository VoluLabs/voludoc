/**
 * Zero-dependency, single-pass syntax highlighter for VoluDoc fenced code blocks.
 * Produces safe HTML-escaped output wrapped in semantic `.hl-*` token spans.
 */

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function span(cls: string, rawText: string): string {
  return `<span class="hl-${cls}">${escapeHtml(rawText)}</span>`;
}

type TokenRule = {
  regex: RegExp;
  cls: string | ((match: RegExpExecArray) => string);
};

function tokenizeWithRules(code: string, rules: TokenRule[]): string {
  let out = '';
  let pos = 0;
  const len = code.length;

  while (pos < len) {
    let bestMatch: RegExpExecArray | null = null;
    let bestRule: TokenRule | null = null;

    for (const rule of rules) {
      rule.regex.lastIndex = pos;
      const m = rule.regex.exec(code);
      if (m && m.index === pos && m[0].length > 0) {
        bestMatch = m;
        bestRule = rule;
        break;
      }
    }

    if (bestMatch && bestRule) {
      const cls = typeof bestRule.cls === 'function' ? bestRule.cls(bestMatch) : bestRule.cls;
      if (cls) {
        out += span(cls, bestMatch[0]);
      } else {
        out += escapeHtml(bestMatch[0]);
      }
      pos += bestMatch[0].length;
    } else {
      // Advance until next interesting character or by 1 char
      out += escapeHtml(code[pos]);
      pos += 1;
    }
  }

  return out;
}

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
  'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'false', 'finally',
  'for', 'from', 'function', 'get', 'if', 'implements', 'import', 'in', 'instanceof',
  'interface', 'let', 'new', 'null', 'of', 'package', 'private', 'protected', 'public',
  'readonly', 'return', 'set', 'static', 'super', 'switch', 'this', 'throw', 'true',
  'try', 'type', 'typeof', 'undefined', 'var', 'void', 'while', 'with', 'yield', 'as',
]);

const PY_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
  'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise',
  'return', 'try', 'while', 'with', 'yield', 'self',
]);

const GO_KEYWORDS = new Set([
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough',
  'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map', 'package', 'range',
  'return', 'select', 'struct', 'switch', 'type', 'var', 'true', 'false', 'nil', 'iota',
]);

const RUST_KEYWORDS = new Set([
  'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn', 'else', 'enum',
  'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop', 'match', 'mod',
  'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self', 'static', 'struct', 'super',
  'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while', 'Some', 'None', 'Ok', 'Err',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
  'CREATE', 'TABLE', 'ALTER', 'DROP', 'INDEX', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'OUTER',
  'ON', 'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'ORDER', 'BY', 'GROUP', 'HAVING',
  'LIMIT', 'OFFSET', 'DISTINCT', 'UNION', 'ALL', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'DEFAULT', 'UNIQUE', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'ASC', 'DESC', 'TRUE', 'FALSE',
]);

const BASH_KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case',
  'esac', 'function', 'return', 'local', 'export', 'unset', 'readonly', 'shift', 'exit',
  'echo', 'cd', 'pwd', 'ls', 'cp', 'mv', 'rm', 'mkdir', 'cat', 'grep', 'sed', 'awk',
  'curl', 'git', 'npm', 'npx', 'yarn', 'pnpm', 'node', 'voludoc', 'docker', 'sudo', 'true', 'false',
]);

function makeCLikeRules(keywords: Set<string>, hashComments = false, sqlMode = false): TokenRule[] {
  const rules: TokenRule[] = [];

  if (sqlMode) {
    rules.push({ regex: /--[^\n]*/y, cls: 'com' });
    rules.push({ regex: /\/\*[\s\S]*?\*\//y, cls: 'com' });
  } else if (hashComments) {
    rules.push({ regex: /#[^\n]*/y, cls: 'com' });
  } else {
    rules.push({ regex: /\/\/[^\n]*/y, cls: 'com' });
    rules.push({ regex: /\/\*[\s\S]*?\*\//y, cls: 'com' });
  }

  // Strings (triple-quoted for Python, backtick template, double, single)
  if (hashComments) {
    rules.push({ regex: /"""[\s\S]*?"""|'''[\s\S]*?'''/y, cls: 'str' });
  }
  rules.push({ regex: /`(?:\\[\s\S]|[^`\\])*`/y, cls: 'str' });
  rules.push({ regex: /"(?:\\.|[^"\\\n])*"/y, cls: 'str' });
  rules.push({ regex: /'(?:\\.|[^'\\\n])*'/y, cls: 'str' });

  // Numbers (hex, binary, float, int)
  rules.push({ regex: /\b(?:0x[0-9a-fA-F_]+|0b[01_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?\d+)?)\b/y, cls: 'num' });

  // Identifiers (keywords, function calls, PascalCase types)
  rules.push({
    regex: /\b[A-Za-z_$][\w$]*(?=\s*\()/y,
    cls: (m) => {
      const word = sqlMode ? m[0].toUpperCase() : m[0];
      return keywords.has(word) ? 'kw' : 'fn';
    },
  });

  rules.push({
    regex: /\b[A-Za-z_$][\w$]*\b/y,
    cls: (m) => {
      const word = m[0];
      if (keywords.has(sqlMode ? word.toUpperCase() : word)) return 'kw';
      if (!sqlMode && /^[A-Z][A-Za-z0-9_]*$/.test(word) && /[a-z]/.test(word)) return 'type';
      return '';
    },
  });

  return rules;
}

function highlightJson(code: string): string {
  const rules: TokenRule[] = [
    { regex: /\/\/[^\n]*/y, cls: 'com' },
    { regex: /\/\*[\s\S]*?\*\//y, cls: 'com' },
    // Property key before colon
    { regex: /"(?:\\.|[^"\\\n])*"(?=\s*:)/y, cls: 'prop' },
    // String value
    { regex: /"(?:\\.|[^"\\\n])*"/y, cls: 'str' },
    // Booleans / null
    { regex: /\b(?:true|false|null)\b/y, cls: 'kw' },
    // Numbers
    { regex: /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/y, cls: 'num' },
  ];
  return tokenizeWithRules(code, rules);
}

function highlightYaml(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      // Pure comment line
      if (/^\s*#/.test(line)) {
        return span('com', line);
      }
      // Key: value line
      const kvMatch = line.match(/^(\s*(?:-\s+)?)([A-Za-z0-9_.-]+)(\s*:\s*)(.*)$/);
      if (kvMatch) {
        const [, indent, key, colon, rest] = kvMatch;
        return `${escapeHtml(indent)}${span('prop', key)}${escapeHtml(colon)}${highlightYamlValue(rest)}`;
      }
      // List item
      const listMatch = line.match(/^(\s*-\s+)(.*)$/);
      if (listMatch) {
        return `${escapeHtml(listMatch[1])}${highlightYamlValue(listMatch[2])}`;
      }
      return escapeHtml(line);
    })
    .join('\n');
}

function highlightYamlValue(val: string): string {
  if (!val) return '';
  const rules: TokenRule[] = [
    { regex: /#[^\n]*/y, cls: 'com' },
    { regex: /"(?:\\.|[^"\\\n])*"/y, cls: 'str' },
    { regex: /'(?:''|[^'\n])*'/y, cls: 'str' },
    { regex: /\b(?:true|false|null|yes|no|on|off)\b/iy, cls: 'kw' },
    { regex: /\b\d+(?:\.\d+)?\b/y, cls: 'num' },
  ];
  return tokenizeWithRules(val, rules);
}

function highlightMarkup(code: string): string {
  const rules: TokenRule[] = [
    { regex: /<!--[\s\S]*?-->/y, cls: 'com' },
    { regex: /<!DOCTYPE[^>]*>/iy, cls: 'kw' },
    {
      regex: /<\/?[A-Za-z][\w:-]*|\/>|>/y,
      cls: 'tag',
    },
    { regex: /"(?:\\.|[^"\\])*"/y, cls: 'str' },
    { regex: /'(?:\\.|[^'\\])*'/y, cls: 'str' },
    { regex: /\b[A-Za-z_:][\w:.-]*(?=\s*=)/y, cls: 'attr' },
  ];
  return tokenizeWithRules(code, rules);
}

function highlightCss(code: string): string {
  const rules: TokenRule[] = [
    { regex: /\/\*[\s\S]*?\*\//y, cls: 'com' },
    { regex: /@[a-zA-Z-]+/y, cls: 'kw' },
    { regex: /"(?:\\.|[^"\\\n])*"/y, cls: 'str' },
    { regex: /'(?:\\.|[^'\\\n])*'/y, cls: 'str' },
    { regex: /#[0-9a-fA-F]{3,8}\b/y, cls: 'num' },
    { regex: /-?\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|deg|fr)?\b/y, cls: 'num' },
    { regex: /--[a-zA-Z0-9_-]+/y, cls: 'prop' },
    { regex: /[a-z-]+(?=\s*:)/y, cls: 'prop' },
    { regex: /[.#][a-zA-Z_-][\w-]*/y, cls: 'type' },
  ];
  return tokenizeWithRules(code, rules);
}

function highlightBash(code: string): string {
  const rules: TokenRule[] = [
    { regex: /#[^\n]*/y, cls: 'com' },
    { regex: /"(?:\\.|[^"\\])*"/y, cls: 'str' },
    { regex: /'[^']*'/y, cls: 'str' },
    { regex: /\$\{[^}]+\}|\$[A-Za-z_]\w*/y, cls: 'prop' },
    { regex: /\s--?[A-Za-z0-9-]+/y, cls: 'attr' },
    { regex: /\b\d+(?:\.\d+)?\b/y, cls: 'num' },
    {
      regex: /\b[A-Za-z_][\w-]*\b/y,
      cls: (m) => (BASH_KEYWORDS.has(m[0]) ? 'kw' : ''),
    },
  ];
  return tokenizeWithRules(code, rules);
}

function highlightMarkdown(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      if (/^\s*#{1,6}\s+/.test(line)) {
        return span('kw', line);
      }
      if (/^\s*```/.test(line)) {
        return span('com', line);
      }
      const rules: TokenRule[] = [
        { regex: /`[^`\n]+`/y, cls: 'str' },
        { regex: /\*\*[^*\n]+\*\*/y, cls: 'type' },
        { regex: /\[[^\]]+\]\([^)]+\)/y, cls: 'fn' },
      ];
      return tokenizeWithRules(line, rules);
    })
    .join('\n');
}

/**
 * Highlights raw source code for a given language alias into HTML-safe span tokens.
 * Unknown or empty languages are returned cleanly HTML-escaped.
 */
export function highlightCode(code: string, language?: string): string {
  if (!code) return '';
  const lang = (language || '').trim().toLowerCase();

  switch (lang) {
    case 'js':
    case 'javascript':
    case 'ts':
    case 'typescript':
    case 'jsx':
    case 'tsx':
    case 'mjs':
    case 'cjs':
      return tokenizeWithRules(code, makeCLikeRules(JS_KEYWORDS));
    case 'json':
    case 'jsonc':
      return highlightJson(code);
    case 'yaml':
    case 'yml':
      return highlightYaml(code);
    case 'html':
    case 'xml':
    case 'svg':
    case 'htm':
      return highlightMarkup(code);
    case 'css':
    case 'scss':
    case 'less':
      return highlightCss(code);
    case 'bash':
    case 'sh':
    case 'shell':
    case 'zsh':
    case 'console':
      return highlightBash(code);
    case 'py':
    case 'python':
      return tokenizeWithRules(code, makeCLikeRules(PY_KEYWORDS, true));
    case 'go':
    case 'golang':
      return tokenizeWithRules(code, makeCLikeRules(GO_KEYWORDS));
    case 'rs':
    case 'rust':
      return tokenizeWithRules(code, makeCLikeRules(RUST_KEYWORDS));
    case 'sql':
      return tokenizeWithRules(code, makeCLikeRules(SQL_KEYWORDS, false, true));
    case 'md':
    case 'markdown':
      return highlightMarkdown(code);
    default:
      return escapeHtml(code);
  }
}
