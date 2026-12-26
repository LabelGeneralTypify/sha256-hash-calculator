// Hashing and checksum parsing. The page and the tests import this same file.
export const ALGORITHMS = [256, 384, 512];

export async function digest(bytes, bits) {
  return new Uint8Array(await globalThis.crypto.subtle.digest(`SHA-${bits}`, bytes));
}

export const toHex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));

export const utf8 = (text) => new TextEncoder().encode(text);

export async function hashAll(bytes) {
  const rows = await Promise.all(ALGORITHMS.map(async (bits) => {
    const raw = await digest(bytes, bits);
    return [bits, { hex: toHex(raw), base64: toBase64(raw) }];
  }));
  return Object.fromEntries(rows);
}

const bitsForHex = { 64: 256, 96: 384, 128: 512 };

function fromHex(value, name = null) {
  const hex = value.replace(/[\s:]/g, '').toLowerCase();
  if (!/^[0-9a-f]+$/.test(hex) || !bitsForHex[hex.length]) return null;
  return { bits: bitsForHex[hex.length], hex, name };
}

function parseLine(line) {
  let m;
  // Subresource Integrity: sha256-<base64>
  if ((m = line.match(/^sha(256|384|512)-([A-Za-z0-9+/]+={0,2})$/))) {
    let raw;
    try { raw = atob(m[2]); } catch { return null; }
    if (raw.length * 8 !== Number(m[1])) return null;
    const hex = toHex(Uint8Array.from(raw, (c) => c.charCodeAt(0)));
    return { bits: Number(m[1]), hex, name: null };
  }
  // BSD and OpenSSL: SHA256 (file.iso) = <hex>
  if ((m = line.match(/^(?:SHA2?-?)(256|384|512)\s*\((.*)\)\s*=\s*([0-9A-Fa-f]+)$/i))) {
    const entry = fromHex(m[3], m[2]);
    return entry && entry.bits === Number(m[1]) ? entry : null;
  }
  // Prefixed: sha256:<hex>
  if ((m = line.match(/^sha-?(256|384|512)\s*[:=]\s*(.+)$/i))) {
    const entry = fromHex(m[2]);
    return entry && entry.bits === Number(m[1]) ? entry : null;
  }
  // sha256sum and shasum: <hex>  file.iso  (or  <hex> *file.iso)
  if ((m = line.match(/^([0-9A-Fa-f]{64}|[0-9A-Fa-f]{96}|[0-9A-Fa-f]{128})(?: [ *]|\t)(.+)$/))) {
    return fromHex(m[1], m[2]);
  }
  // Bare hex, possibly grouped with spaces or colons
  return fromHex(line);
}

export function parseExpected(input) {
  return input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    .map(parseLine).filter(Boolean);
}

const baseName = (path) => path.split(/[\\/]/).pop();

/**
 * Compare computed hashes with whatever the user pasted.
 * If a checksum list names the chosen file, only that line counts.
 */
export function compare(hashes, input, fileName = null) {
  let entries = parseExpected(input);
  if (!entries.length) return { status: 'unreadable' };
  if (fileName !== null) {
    const named = entries.filter((e) => e.name && baseName(e.name) === fileName);
    if (named.length) entries = named;
  }
  const hit = entries.find((e) => hashes[e.bits].hex === e.hex);
  if (hit) {
    const otherName = fileName !== null && hit.name && baseName(hit.name) !== fileName;
    return { status: 'match', bits: hit.bits, listedAs: otherName ? hit.name : null };
  }
  return { status: 'mismatch', bits: [...new Set(entries.map((e) => e.bits))] };
}
