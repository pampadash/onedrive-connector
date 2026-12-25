import { completeMicrosoftLogin } from '../../src/microsoft-auth.js';
export const config = { path: '/auth/callback' };
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET' } });
  const url = new URL(request.url);
  const code = url.searchParams.get('code') ?? '';
  const state = url.searchParams.get('state') ?? '';
  if (url.searchParams.has('error')) return new Response('A autorização Microsoft foi cancelada ou recusada.', { status: 400 });
  if (!code || !state) return new Response('Resposta OAuth incompleta.', { status: 400 });
  try { await completeMicrosoftLogin(code, state); return new Response('OneDrive conectado. Você pode fechar esta janela.', { status: 200 }); }
  catch (error) { console.error('Falha no callback OAuth:', error instanceof Error ? error.message : 'erro desconhecido'); return new Response('Não foi possível concluir a conexão. Reinicie o fluxo em /auth/login.', { status: 400 }); }
}
