import { getStore } from '@netlify/blobs';
import { promises as fs } from 'node:fs';
import { dirname } from 'node:path';

const isNetlify = Boolean(process.env.NETLIFY || process.env.NETLIFY_SITE_ID);
const store = isNetlify ? getStore('onedrive-connector-private') : null;

export async function readSecretBlob(key: string): Promise<string | null> {
  if (store) return await store.get(key, { type: 'text', consistency: 'strong' });
  const path = key === 'msal-cache' ? (process.env.TOKEN_CACHE_PATH ?? '.data/msal-cache.enc') : `.data/${Buffer.from(key).toString('base64url')}.json`;
  try { return await fs.readFile(path, 'utf8'); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}

export async function writeSecretBlob(key: string, value: string): Promise<void> {
  if (store) { await store.set(key, value); return; }
  const path = key === 'msal-cache' ? (process.env.TOKEN_CACHE_PATH ?? '.data/msal-cache.enc') : `.data/${Buffer.from(key).toString('base64url')}.json`;
  await fs.mkdir(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await fs.writeFile(temp, value, { mode: 0o600 });
  await fs.rename(temp, path);
}

export async function deleteSecretBlob(key: string): Promise<void> {
  if (store) { await store.delete(key); return; }
  const path = key === 'msal-cache' ? (process.env.TOKEN_CACHE_PATH ?? '.data/msal-cache.enc') : `.data/${Buffer.from(key).toString('base64url')}.json`;
  try { await fs.unlink(path); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
}
