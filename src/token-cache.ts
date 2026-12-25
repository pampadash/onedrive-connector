import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { ICachePlugin, TokenCacheContext } from '@azure/msal-node';
import { config } from './config.js';
import { readSecretBlob, writeSecretBlob } from './storage.js';

const key = Buffer.from(config.TOKEN_CACHE_ENCRYPTION_KEY, 'hex');

function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([Buffer.from('ODC1'), iv, tag, body]).toString('base64');
}

function decrypt(encoded: string): string {
  const blob = Buffer.from(encoded, 'base64');
  if (blob.length < 32 || blob.subarray(0, 4).toString() !== 'ODC1') throw new Error('Formato do cache MSAL inválido.');
  const decipher = createDecipheriv('aes-256-gcm', key, blob.subarray(4, 16));
  decipher.setAuthTag(blob.subarray(16, 32));
  return Buffer.concat([decipher.update(blob.subarray(32)), decipher.final()]).toString('utf8');
}

export const encryptedCachePlugin: ICachePlugin = {
  async beforeCacheAccess(context: TokenCacheContext) {
    const encoded = await readSecretBlob('msal-cache');
    if (encoded) context.tokenCache.deserialize(decrypt(encoded));
  },
  async afterCacheAccess(context: TokenCacheContext) {
    if (context.cacheHasChanged) await writeSecretBlob('msal-cache', encrypt(context.tokenCache.serialize()));
  }
};
