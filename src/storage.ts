import { getStore } from '@netlify/blobs';
import { promises as fs } from 'node:fs';
import { dirname } from 'node:path';

function getNetlifyStore() {
  // Netlify Functions expõe SITE_ID; o armazenamento é aberto sob demanda,
  // evitando inicialização prematura durante o carregamento do módulo.
  if (!process.env.SITE_ID && !process.env.NETLIFY_SITE_ID) return null;
  return getStore('onedrive-connector-private');
}

export async function readSecretBlob(key: string): Promise<string | null> {
  const store = getNetlifyStore();
  if (store) return await store.get(key, { type: 'text', consistency: 'strong' });
  const path = key === 'msal-cache' ? (process.env.TOKEN_CACHE_PATH ?? '.data/msal-cache.enc') : `.data/${Buffer.from(key).toString('base64url')}.json`;
  try { return await fs.readFile(path, 'utf8'); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}

export async function writeSecretBlob(key: string, value: string): Promise<void> {
  const store = getNetlifyStore();
  if (store) { await store.set(key, value); return; }
  const path = key === 'msal-cache' ? (process.env.TOKEN_CACHE_PATH ?? '.data/msal-cache.enc') : `.data/${Buffer.from(key).toString('base64url')}.json`;
  await fs.mkdir(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await fs.writeFile(temp, value, { mode: 0o600 });
  await fs.rename(temp, path);
}

export async function deleteSecretBlob(key: string): Promise<void> {
  const store = getNetlifyStore();
  if (store) { await store.delete(key); return; }
  const path = key === 'msal-cache' ? (process.env.TOKEN_CACHE_PATH ?? '.data/msal-cache.enc') : `.data/${Buffer.from(key).toString('base64url')}.json`;
  try { await fs.unlink(path); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
}
