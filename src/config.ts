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
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024)
});

export const config = schema.parse(process.env);
