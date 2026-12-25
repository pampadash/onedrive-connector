import { randomBytes, timingSafeEqual } from 'node:crypto';
import { ConfidentialClientApplication, type Configuration } from '@azure/msal-node';
import { config } from './config.js';
import { encryptedCachePlugin } from './token-cache.js';
import { deleteSecretBlob, readSecretBlob, writeSecretBlob } from './storage.js';

const msalConfig: Configuration = {
  auth: {
    clientId: config.MICROSOFT_CLIENT_ID,
    clientSecret: config.MICROSOFT_CLIENT_SECRET,
    authority: 'https://login.microsoftonline.com/consumers'
  },
  cache: { cachePlugin: encryptedCachePlugin }
};

export const msal = new ConfidentialClientApplication(msalConfig);
const scopes = ['User.Read', 'Files.ReadWrite', 'offline_access'];

export async function createMicrosoftLoginUrl(): Promise<string> {
  const state = randomBytes(32).toString('base64url');
  await writeSecretBlob(`oauth-state:${state}`, JSON.stringify({ expiresAt: Date.now() + 10 * 60_000 }));
  return msal.getAuthCodeUrl({ scopes, redirectUri: config.MICROSOFT_REDIRECT_URI, state, prompt: 'select_account' });
}

export async function completeMicrosoftLogin(code: string, state: string): Promise<void> {
  const key = `oauth-state:${state}`;
  const stored = await readSecretBlob(key);
  await deleteSecretBlob(key);
  if (!stored) throw new Error('Estado OAuth inválido ou já utilizado.');
  const data = JSON.parse(stored) as { expiresAt?: number };
  if (!data.expiresAt || data.expiresAt < Date.now()) throw new Error('Estado OAuth expirado.');
  await msal.acquireTokenByCode({ code, scopes, redirectUri: config.MICROSOFT_REDIRECT_URI });
}

export async function getGraphAccessToken(): Promise<string> {
  const accounts = await msal.getTokenCache().getAllAccounts();
  if (!accounts.length) throw new Error('OneDrive ainda não foi conectado. Abra /auth/login.');
  const result = await msal.acquireTokenSilent({ account: accounts[0]!, scopes });
  if (!result?.accessToken) throw new Error('Não foi possível renovar a autorização Microsoft.');
  return result.accessToken;
}

export function isValidMcpToken(candidate: string | undefined): boolean {
  if (!candidate) return false;
  const expected = Buffer.from(config.MCP_ACCESS_TOKEN);
  const received = Buffer.from(candidate);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function isValidSetupAuth(header: string | null): boolean {
  if (!header?.startsWith('Basic ')) return false;
  let decoded = '';
  try { decoded = Buffer.from(header.slice(6), 'base64').toString('utf8'); } catch { return false; }
  const split = decoded.indexOf(':');
  if (split < 0) return false;
  const user = Buffer.from(decoded.slice(0, split));
  const pass = Buffer.from(decoded.slice(split + 1));
  const expectedUser = Buffer.from(config.SETUP_USERNAME);
  const expectedPass = Buffer.from(config.SETUP_PASSWORD);
  return user.length === expectedUser.length && pass.length === expectedPass.length && timingSafeEqual(user, expectedUser) && timingSafeEqual(pass, expectedPass);
}
