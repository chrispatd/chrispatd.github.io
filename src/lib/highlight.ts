// Tiny build-time highlighter for the code windows. Returns [className, text] tokens per line;
// rendering them as elements (not HTML strings) keeps the page free of set:html and Trusted Types sinks.
export type Tok = [string, string];
export type Lang = 'php' | 'sql' | 'ini' | 'yaml' | 'apache' | 'shell' | 'diff';

const KEYWORDS: Record<Lang, string[]> = {
  php: ['final', 'class', 'extends', 'public', 'private', 'protected', 'function', 'return', 'array', 'new', 'if', 'fn', 'use', 'static', 'self', 'string', 'int', 'bool', 'void', 'implements', 'throw', 'abort'],
  sql: ['CREATE', 'MATERIALIZED', 'VIEW', 'AS', 'SELECT', 'FROM', 'JOIN', 'ON', 'GROUP', 'BY', 'INDEX', 'UNIQUE', 'REFRESH', 'CONCURRENTLY', 'WHERE', 'SUM', 'AND'],
  ini: ['true', 'false', 'Off', 'On'],
  yaml: [],
  apache: ['FilesMatch', 'Require', 'all', 'denied', 'php_flag', 'engine', 'off', 'Options', 'Header', 'always', 'set'],
  shell: [],
  diff: [],
};

const COMMENT: Record<Lang, RegExp | null> = {
  php: /\/\/.*$/,
  sql: /--.*$/,
  ini: /[#;].*$/,
  yaml: /#.*$/,
  apache: /#.*$/,
  shell: /#.*$/,
  diff: null,
};

export function highlight(src: string, lang: Lang): Tok[][] {
  return src.replace(/^\n|\n\s*$/g, '').split('\n').map((line) => tokenize(line, lang));
}

function tokenize(line: string, lang: Lang): Tok[] {
  if (lang === 'diff') {
    if (line.startsWith('+')) return [['tok-add', line]];
    if (line.startsWith('-')) return [['tok-del', line]];
    return tokenize(line, 'php');
  }
  if (lang === 'shell') {
    if (line.startsWith('$ ')) return [['tok-k', '$ '], ['tok-f', line.slice(2)]];
    if (/^\s*(✓|ok)/.test(line)) return [['tok-ok', line]];
    return [['tok-c', line]];
  }
  const out: Tok[] = [];
  const comment = COMMENT[lang]?.exec(line);
  const code = comment ? line.slice(0, comment.index) : line;
  const kw = new Set(KEYWORDS[lang]);
  // strings | $vars | numbers | words | anything else
  const re = /('[^']*'|"[^"]*")|(\$[A-Za-z_]\w*)|(\b\d[\d_.]*\b)|([A-Za-z_][\w-]*)|(\s+|.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    const [t, str, v, num, word] = m;
    if (str) out.push(['tok-s', t]);
    else if (v) out.push(['tok-v', t]);
    else if (num) out.push(['tok-n', t]);
    else if (word) {
      const next = code.slice(re.lastIndex).trimStart();
      if (kw.has(word)) out.push(['tok-k', t]);
      else if (lang === 'yaml' && next.startsWith(':')) out.push(['tok-t', t]);
      else if (lang === 'ini' && next.startsWith('=')) out.push(['tok-t', t]);
      else if (next.startsWith('(')) out.push(['tok-f', t]);
      else if (/^[A-Z][a-z]/.test(t)) out.push(['tok-t', t]);
      else out.push(['', t]);
    } else out.push(['', t]);
  }
  if (comment) out.push(['tok-c', comment[0]]);
  // merge adjacent plain tokens
  return out.reduce<Tok[]>((acc, tok) => {
    const last = acc[acc.length - 1];
    if (last && last[0] === tok[0]) last[1] += tok[1];
    else acc.push([tok[0], tok[1]]);
    return acc;
  }, []);
}
