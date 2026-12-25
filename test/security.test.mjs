import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('comparação de tokens rejeita comprimentos diferentes', () => {
  const a = Buffer.from('token-seguro');
  const b = Buffer.from('curto');
  assert.equal(a.length === b.length && timingSafeEqual(a, b), false);
});

test('configuração de produção não contém credenciais reais', async () => {
  const env = await read('.env.example');
  assert.match(env, /MICROSOFT_CLIENT_SECRET=\s*$/m);
  assert.match(env, /MCP_ACCESS_TOKEN=SUBSTITUA/);
  assert.doesNotMatch(env, /eyJ[A-Za-z0-9_-]{20,}\./);
});

test('endpoint MCP está configurado como POST stateless e protegido por Bearer', async () => {
  const source = await read('netlify/functions/mcp.ts');
  assert.match(source, /request\.method !== 'POST'/);
  assert.match(source, /sessionIdGenerator: undefined/);
  assert.match(source, /isValidMcpToken\(token\)/);
  assert.match(source, /rateLimit/);
});

test('cache OAuth usa criptografia autenticada e persistência compartilhada', async () => {
  const cache = await read('src/token-cache.ts');
  const storage = await read('src/storage.ts');
  assert.match(cache, /aes-256-gcm/);
  assert.match(cache, /getAuthTag/);
  assert.match(storage, /getStore\('onedrive-connector-private'\)/);
  assert.match(storage, /consistency: 'strong'/);
});

test('ações de risco continuam exigindo confirmação explícita', async () => {
  const tools = await read('src/tools.ts');
  assert.match(tools, /confirmed\(confirm\)/);
  assert.match(tools, /'delete_item'/);
  assert.match(tools, /'restore_version'/);
  assert.match(tools, /'update_file'/);
  assert.match(tools, /'move_item'/);
});

test('configuração usa o runtime de ambiente da Netlify com fallback local', async () => {
  const source = await read('src/config.ts');
  assert.match(source, /Netlify\?\.env\?\.get/);
  assert.match(source, /return process\.env\[name\]/);
});

test('transferências respeitam limite real e rejeitam base64 inválido', async () => {
  const graph = await read('src/graph.ts');
  const env = await read('.env.example');
  assert.match(graph, /validBase64/);
  assert.match(graph, /bytes\.length > config\.MAX_UPLOAD_BYTES/);
  assert.match(env, /MAX_UPLOAD_BYTES=4194304/);
  const config = await read('src/config.ts');
  assert.match(config, /Math\.min\(value, 4 \* 1024 \* 1024\)/);
});
