import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, digest, hashAll, parseExpected, toHex, utf8 } from '../hash.js';

const vectors = JSON.parse(readFileSync(new URL('../vectors/nist-sha2.json', import.meta.url)));

function message(v) {
  if ('text' in v) return utf8(v.text);
  if ('hex' in v) return Uint8Array.from(v.hex.match(/../g), (h) => parseInt(h, 16));
  return new Uint8Array(v.count).fill(v.byte);
}

for (const v of vectors) {
  const label = 'text' in v ? `${v.text.length} characters`
    : 'hex' in v ? `0x${v.hex}` : `${v.count} x 0x${v.byte.toString(16).padStart(2, '0')}`;
  test(`NIST SHA-${v.bits}: ${label}`, async () => {
    assert.equal(toHex(await digest(message(v), v.bits)), v.digest);
  });
}

const abc = await hashAll(utf8('abc'));
const h = abc[256].hex;

test('reads the common checksum formats', () => {
  const lines = [
    h,
    h.toUpperCase(),
    h.match(/.{8}/g).join(' '),
    h.match(/../g).join(':'),
    `${h}  abc.txt`,
    `${h} *abc.txt`,
    `SHA256 (abc.txt) = ${h}`,
    `SHA2-256(abc.txt)= ${h}`,
    `sha256:${h}`,
    `sha256-${abc[256].base64}`,
  ];
  for (const line of lines) {
    assert.deepEqual(compare(abc, line), { status: 'match', bits: 256, listedAs: null }, line);
  }
});

test('picks the algorithm from the length', () => {
  for (const bits of [256, 384, 512]) {
    assert.equal(compare(abc, abc[bits].hex).bits, bits);
  }
});

test('one changed character is a mismatch', () => {
  const wrong = (h[0] === '0' ? '1' : '0') + h.slice(1);
  assert.equal(compare(abc, wrong).status, 'mismatch');
});

test('a checksum list is matched by file name', () => {
  const other = 'e'.repeat(64);
  const list = `${other}  other.iso\n${h}  dir/abc.txt\n`;
  assert.equal(compare(abc, list, 'abc.txt').status, 'match');
  // The chosen file is listed with a different value, so another line must not rescue it.
  assert.equal(compare(abc, list, 'other.iso').status, 'mismatch');
  assert.equal(compare(abc, list, 'renamed.txt').listedAs, 'dir/abc.txt');
});

test('rejects text that holds no SHA-2 value', () => {
  for (const input of ['', 'hello', h.slice(1), 'd41d8cd98f00b204e9800998ecf8427e',
    `sha512-${abc[256].base64}`, `SHA512 (a) = ${h}`]) {
    assert.deepEqual(parseExpected(input), [], input);
  }
});
