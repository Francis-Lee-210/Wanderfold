/** JCS serialization for parsed JSON values; no runtime or rendering dependencies. */
export function canonicalJson(value: unknown): string {
  const parents = new Set<object>();
  function string(text: string): string {
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = text.charCodeAt(++i);
        if (!(next >= 0xdc00 && next <= 0xdfff)) throw new TypeError('Invalid Unicode surrogate');
      } else if (code >= 0xdc00 && code <= 0xdfff) {
        throw new TypeError('Invalid Unicode surrogate');
      }
    }
    return JSON.stringify(text);
  }
  function visit(item: unknown, depth: number): string {
    if (depth > 64) throw new TypeError('JSON nesting limit exceeded');
    if (item === null) return 'null';
    if (typeof item === 'string') return string(item);
    if (typeof item === 'boolean') return item ? 'true' : 'false';
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) throw new TypeError('Non-finite JSON number');
      return JSON.stringify(item);
    }
    if (typeof item !== 'object') throw new TypeError('Unsupported JSON value');
    if (parents.has(item)) throw new TypeError('Cyclic JSON value');
    parents.add(item);
    let result: string;
    if (Array.isArray(item)) {
      // Array.from exposes holes as undefined so they cannot silently become null.
      result = `[${Array.from(item, (entry) => visit(entry, depth + 1)).join(',')}]`;
    } else {
      const prototype: unknown = Object.getPrototypeOf(item);
      if (prototype !== Object.prototype && prototype !== null) throw new TypeError('Expected JSON object');
      if (Object.getOwnPropertySymbols(item).length) throw new TypeError('Symbol keys are not JSON');
      const record = item as Record<string, unknown>;
      result = `{${Object.keys(record).sort().map((key) => `${string(key)}:${visit(record[key], depth + 1)}`).join(',')}}`;
    }
    parents.delete(item);
    return result;
  }
  return visit(value, 0);
}

/** Browser and Node share the standard Web Crypto implementation. */
export async function canonicalHash(value: unknown): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalJson(value)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
