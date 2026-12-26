import { ALGORITHMS, compare, hashAll, utf8 } from './hash.js';

const $ = (id) => document.getElementById(id);
const text = $('text');
const file = $('file');
const expected = $('expected');
const verdict = $('verdict');
const status = $('status');

let current = null; // { hashes, fileName }
let job = 0;        // newer input wins over a slow older one

function render() {
  for (const bits of ALGORITHMS) {
    $(`hex${bits}`).textContent = current ? current.hashes[bits].hex : '';
    $(`b64${bits}`).textContent = current ? `sha${bits}-${current.hashes[bits].base64}` : '';
  }
  showVerdict();
}

function showVerdict() {
  verdict.className = '';
  verdict.textContent = '';
  if (!current || !expected.value.trim()) return;
  const result = compare(current.hashes, expected.value, current.fileName);
  verdict.className = result.status;
  if (result.status === 'match') {
    verdict.textContent = result.listedAs
      ? `SHA-${result.bits} matches, but the line names ${result.listedAs}`
      : `Match (SHA-${result.bits})`;
  } else if (result.status === 'mismatch') {
    verdict.textContent = `No match (compared as SHA-${result.bits.join(', SHA-')})`;
  } else {
    verdict.textContent = 'No SHA-256, SHA-384 or SHA-512 value found in that text';
  }
}

async function run(read, fileName, label) {
  const mine = ++job;
  current = null;
  render();
  status.textContent = `Hashing ${label}...`;
  try {
    const bytes = await read();
    const hashes = await hashAll(bytes);
    if (mine !== job) return;
    current = { hashes, fileName };
    status.textContent = `${label}: ${bytes.byteLength.toLocaleString('en-US')} bytes`;
    render();
  } catch (error) {
    if (mine !== job) return;
    status.textContent = `Could not hash ${label}: ${error.message}`;
  }
}

function hashText() {
  file.value = '';
  run(async () => utf8(text.value), null, 'Text');
}

function hashFile(chosen) {
  if (chosen) run(async () => new Uint8Array(await chosen.arrayBuffer()), chosen.name, chosen.name);
}

text.addEventListener('input', hashText);
file.addEventListener('change', () => hashFile(file.files[0]));
expected.addEventListener('input', showVerdict);

const drop = $('drop');
for (const type of ['dragover', 'drop']) {
  window.addEventListener(type, (event) => event.preventDefault());
}
drop.addEventListener('drop', (event) => hashFile(event.dataTransfer.files[0]));

document.addEventListener('click', async (event) => {
  const id = event.target.dataset?.copy;
  if (!id || !$(id).textContent) return;
  await navigator.clipboard.writeText($(id).textContent);
  event.target.textContent = 'Copied';
  setTimeout(() => { event.target.textContent = 'Copy'; }, 1200);
});

if (!globalThis.crypto?.subtle) {
  status.textContent = 'Web Crypto needs HTTPS or localhost.';
} else {
  hashText();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
    navigator.serviceWorker.ready.then(() => { $('offline').textContent = 'Saved for offline use.'; });
  }
}
