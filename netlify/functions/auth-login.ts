import { createMicrosoftLoginUrl, isValidSetupAuth } from '../../src/microsoft-auth.js';
export const config = { path: '/auth/login' };
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET' } });
  if (!isValidSetupAuth(request.headers.get('authorization'))) return new Response('Autenticação administrativa necessária.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="OneDrive Connector setup"' } });
  try { return Response.redirect(await createMicrosoftLoginUrl(), 302); }
  catch (error) { console.error('Falha ao iniciar OAuth:', error instanceof Error ? error.message : 'erro desconhecido'); return new Response('Não foi possível iniciar a autorização Microsoft.', { status: 500 }); }
}
