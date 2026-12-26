// Prints the digest sizes and the "abc" values quoted in the README.
import { ALGORITHMS, hashAll, utf8 } from '../hash.js';

const hashes = await hashAll(utf8('abc'));
console.log('algorithm  bits  hex  base64');
for (const bits of ALGORITHMS) {
  const { hex, base64 } = hashes[bits];
  console.log(`SHA-${bits}    ${bits}   ${String(hex.length).padEnd(4)} ${base64.length}`);
}
console.log(`\nSHA-256("abc") = ${hashes[256].hex}`);
console.log(`sha256-${hashes[256].base64}`);
