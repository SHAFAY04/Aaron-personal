/**
 * Repairs common JSON defects that LLMs produce.
 *
 * Handles, in order:
 *  1. Markdown code fences  (```json ... ``` or ``` ... ```)
 *  2. Leading / trailing prose outside the outermost { }
 *  3. JavaScript-style single-line comments  //
 *  4. JavaScript-style block comments        /* ... *\/
 *  5. Trailing commas before } or ]
 *  6. Unescaped newlines / tabs inside string values
 *  7. Truncated JSON — closes every unclosed " [ {
 */
export function sanitizeLlmJson(raw: string): string {
  let s = (raw ?? '').trim();

  // 1. Strip markdown fences
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();

  // 2. Extract the outermost { … } block (handles prose before/after)
  const firstBrace = s.indexOf('{');
  const lastBrace = s.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    s = s.slice(firstBrace, lastBrace + 1);
  }

  // 3. Remove comments (// and /* */) that are outside strings
  s = removeComments(s);

  // 4. Remove trailing commas before } or ]
  s = s.replace(/,(\s*[}\]])/g, '$1');

  // 5. Escape bare newlines / tabs inside string values
  s = fixStringNewlines(s);

  // 6. Attempt parse — if it still fails, try to close truncated JSON
  try {
    JSON.parse(s);
    return s;
  } catch {
    s = closeTruncated(s);
  }

  return s;
}

/**
 * Strips // and /* … *\/ comments that appear outside of string literals.
 */
function removeComments(src: string): string {
  let result = '';
  let i = 0;
  let inString = false;

  while (i < src.length) {
    if (src[i] === '\\\\' && inString) {
      result += src[i] + (src[i + 1] ?? '');
      i += 2;
      continue;
    }
    if (src[i] === '"') {
      inString = !inString;
      result += src[i++];
      continue;
    }
    if (!inString) {
      // Single-line comment
      if (src[i] === '/' && src[i + 1] === '/') {
        while (i < src.length && src[i] !== '\\n') i++;
        continue;
      }
      // Block comment
      if (src[i] === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
    }
    result += src[i++];
  }
  return result;
}

/**
 * Replaces literal newlines and tabs inside JSON string values with \\n / \\t.
 */
function fixStringNewlines(src: string): string {
  let result = '';
  let i = 0;
  let inString = false;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\\\' && inString) {
      result += ch + (src[i + 1] ?? '');
      i += 2;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      result += ch;
      i++;
      continue;
    }
    if (inString && ch === '\\n') {
      result += '\\\\n';
      i++;
      continue;
    }
    if (inString && ch === '\\r') {
      i++;
      continue;
    }
    if (inString && ch === '\\t') {
      result += '\\\\t';
      i++;
      continue;
    }
    result += ch;
    i++;
  }
  return result;
}

/**
 * Attempts to close a truncated JSON string by tracking open brackets/braces.
 */
function closeTruncated(src: string): string {
  const stack: string[] = [];
  let inString = false;
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\\\' && inString) {
      i += 2;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      i++;
      continue;
    }
    if (!inString) {
      if (ch === '{') stack.push('}');
      else if (ch === '[') stack.push(']');
      else if (ch === '}' || ch === ']') stack.pop();
    }
    i++;
  }

  // If we ended mid-string, close it
  if (inString) src += '"';

  // Remove trailing comma that would be left before synthetic closers
  src = src.replace(/,\\s*$/, '');

  // Close all open containers in reverse order
  return src + stack.reverse().join('');
}

