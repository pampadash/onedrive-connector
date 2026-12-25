import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/storage.ts', import.meta.url), 'utf8');

test('Netlify Blobs reconhece SITE_ID e NETLIFY_SITE_ID', () => {
  assert.match(source, /process\.env\.SITE_ID/);
  assert.match(source, /process\.env\.NETLIFY_SITE_ID/);
  assert.match(source, /getStore\('onedrive-connector-private'\)/);
});

test('Netlify Blobs é inicializado sob demanda nas operações de armazenamento', () => {
  assert.match(source, /function getNetlifyStore\(\)/);
  assert.equal((source.match(/const store = getNetlifyStore\(\)/g) ?? []).length, 3);
  assert.doesNotMatch(source, /const store = getStore\(/);
});

test('armazenamento local continua usando o diretório .data', () => {
  assert.match(source, /\.data\/msal-cache\.enc/);
  assert.match(source, /fs\.mkdir\(dirname\(path\), \{ recursive: true \}\)/);
});
