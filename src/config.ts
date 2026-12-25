import { z } from 'zod';

const schema = z.object({
  PUBLIC_BASE_URL: z.string().url(),
  MCP_ACCESS_TOKEN: z.string().min(32),
  SETUP_USERNAME: z.string().min(1).default('admin'),
  SETUP_PASSWORD: z.string().min(24),
  MICROSOFT_CLIENT_ID: z.string().min(1),
  MICROSOFT_CLIENT_SECRET: z.string().min(1),
  MICROSOFT_REDIRECT_URI: z.string().url(),
  TOKEN_CACHE_ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/),
  TOKEN_CACHE_PATH: z.string().default('.data/msal-cache.enc'),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().transform(value => Math.min(value, 4 * 1024 * 1024)).default(4 * 1024 * 1024)
});

type NetlifyRuntimeGlobal = typeof globalThis & {
  Netlify?: {
    env?: { get: (name: string) => string | undefined };
  };
};

function readEnvironmentVariable(name: string): string | undefined {
  try {
    const value = (globalThis as NetlifyRuntimeGlobal).Netlify?.env?.get(name);
    if (value !== undefined) return value;
  } catch {
    // Em desenvolvimento local, usa process.env como alternativa.
  }
  return process.env[name];
}

const environment = {
  PUBLIC_BASE_URL: readEnvironmentVariable('PUBLIC_BASE_URL'),
  MCP_ACCESS_TOKEN: readEnvironmentVariable('MCP_ACCESS_TOKEN'),
  SETUP_USERNAME: readEnvironmentVariable('SETUP_USERNAME'),
  SETUP_PASSWORD: readEnvironmentVariable('SETUP_PASSWORD'),
  MICROSOFT_CLIENT_ID: readEnvironmentVariable('MICROSOFT_CLIENT_ID'),
  MICROSOFT_CLIENT_SECRET: readEnvironmentVariable('MICROSOFT_CLIENT_SECRET'),
  MICROSOFT_REDIRECT_URI: readEnvironmentVariable('MICROSOFT_REDIRECT_URI'),
  TOKEN_CACHE_ENCRYPTION_KEY: readEnvironmentVariable('TOKEN_CACHE_ENCRYPTION_KEY'),
  TOKEN_CACHE_PATH: readEnvironmentVariable('TOKEN_CACHE_PATH'),
  MAX_UPLOAD_BYTES: readEnvironmentVariable('MAX_UPLOAD_BYTES')
};

export const config = schema.parse(environment);
