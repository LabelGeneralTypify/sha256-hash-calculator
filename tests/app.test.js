import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');
const sw = read('sw.js');
const cached = [...sw.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);

test('every cached file exists', () => {
  for (const name of cached.filter(Boolean)) assert.ok(existsSync(new URL(name, root)), name);
});

test('everything the page loads is cached for offline use', () => {
  const html = read('index.html');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const needed = [
    ...[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
    ...manifest.icons.map((i) => i.src),
    'hash.js',
  ];
  for (const name of needed) assert.ok(cached.includes(name), name);
});

test('no script, style or request points to another host', () => {
  for (const name of ['index.html', 'style.css', 'app.js', 'hash.js', 'sw.js']) {
    assert.doesNotMatch(read(name), /https?:\/\//, name);
  }
});

test('the page policy blocks script connections', () => {
  assert.match(read('index.html'), /connect-src 'none'/);
});
